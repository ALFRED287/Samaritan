import { OAuth2Client } from "google-auth-library";
import { Prisma, type SocialProvider, type User } from "@prisma/client";
import "../../config.js";
import { prisma } from "../../db.js";
import { badRequest, unauthorized } from "../../errors.js";
import { publicUser } from "./authService.js";
import { createAccessToken, createRefreshToken, hashToken } from "./tokens.js";

type Profile = {
  provider: SocialProvider;
  providerUserId: string;
  name: string;
  email: string | null;
};

const invalid = (label: string) =>
  unauthorized("INVALID_SOCIAL_TOKEN", `${label} sign-in failed`);

async function verifyGoogle(idToken: string): Promise<Profile> {
  const audience = (process.env.GOOGLE_CLIENT_IDS ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  if (audience.length === 0) {
    throw badRequest(
      "SOCIAL_NOT_CONFIGURED",
      "Google sign-in is not configured",
    );
  }

  try {
    const ticket = await new OAuth2Client().verifyIdToken({
      idToken,
      audience,
    });
    const payload = ticket.getPayload();
    if (!payload?.sub) throw new Error("missing subject");
    return {
      provider: "GOOGLE",
      providerUserId: payload.sub,
      name: payload.name ?? payload.email ?? "Google user",
      email:
        payload.email_verified && payload.email ? payload.email : null,
    };
  } catch {
    throw invalid("Google");
  }
}

type FacebookDebug = {
  data?: {
    is_valid?: boolean;
    app_id?: string;
    user_id?: string;
  };
};
type FacebookMe = { id?: string; name?: string };

async function verifyFacebook(accessToken: string): Promise<Profile> {
  const appId = process.env.FACEBOOK_APP_ID;
  const secret = process.env.FACEBOOK_APP_SECRET;
  if (!appId || !secret) {
    throw badRequest(
      "SOCIAL_NOT_CONFIGURED",
      "Facebook sign-in is not configured",
    );
  }

  try {
    const encode = encodeURIComponent;
    const debugResponse = await fetch(
      `https://graph.facebook.com/debug_token?input_token=${encode(accessToken)}&access_token=${encode(`${appId}|${secret}`)}`,
    );
    const debug = (await debugResponse.json()) as FacebookDebug;
    const facebookId = debug.data?.user_id;
    if (
      !debug.data?.is_valid ||
      debug.data.app_id !== appId ||
      !facebookId
    ) {
      throw new Error("invalid token");
    }

    const meResponse = await fetch(
      `https://graph.facebook.com/me?fields=id,name&access_token=${encode(accessToken)}`,
    );
    const me = (await meResponse.json()) as FacebookMe;
    if (me.id !== facebookId) throw new Error("user mismatch");
    return {
      provider: "FACEBOOK",
      providerUserId: facebookId,
      name: me.name ?? "Facebook user",
      email: null,
    };
  } catch {
    throw invalid("Facebook");
  }
}

async function issueSession(user: User) {
  const refreshToken = createRefreshToken();
  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      tokenHash: hashToken(refreshToken),
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    },
  });
  return {
    accessToken: createAccessToken({ sub: user.id, role: user.role }),
    refreshToken,
    user: publicUser(user),
  };
}

async function signIn(profile: Profile) {
  const where = {
    provider_providerUserId: {
      provider: profile.provider,
      providerUserId: profile.providerUserId,
    },
  };
  let identity = await prisma.socialIdentity.findUnique({
    where,
    include: { user: true },
  });
  let user: User | undefined = identity?.user;

  if (!user) {
    const emailTaken = profile.email
      ? await prisma.user.findUnique({ where: { email: profile.email } })
      : null;
    try {
      user = await prisma.user.create({
        data: {
          fullName: profile.name.slice(0, 100),
          email: emailTaken ? null : profile.email,
          socialIdentities: {
            create: {
              provider: profile.provider,
              providerUserId: profile.providerUserId,
            },
          },
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        identity = await prisma.socialIdentity.findUnique({
          where,
          include: { user: true },
        });
        user = identity?.user;
      }
      if (!user) throw error;
    }
  }

  if (user.status !== "ACTIVE") {
    throw unauthorized("ACCOUNT_SUSPENDED", "Account is suspended");
  }
  return issueSession(user);
}

export const socialAuth = {
  google: async (idToken: string) =>
    signIn(await verifyGoogle(idToken)),
  facebook: async (accessToken: string) =>
    signIn(await verifyFacebook(accessToken)),
};
