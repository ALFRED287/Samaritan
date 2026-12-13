import { Router } from "express";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../../db.js";
import { conflict } from "../../errors.js";
import { requireAuth } from "../../middleware/requireAuth.js";

export const userRouter = Router();

const updateSchema = z
  .object({
    fullName: z.string().trim().min(1).max(100).optional(),
    email: z.string().email().nullable().optional(),
  })
  .strict()
  .refine((input) => Object.keys(input).length > 0);

userRouter.get("/me", requireAuth, async (request, response) => {
  const user = await prisma.user.findUnique({ where: { id: request.authUser!.id } });
  if (!user) return;
  const safeUser = {
    id: user.id,
    fullName: user.fullName,
    phone: user.phone,
    email: user.email,
    role: user.role,
    phoneVerifiedAt: user.phoneVerifiedAt,
    status: user.status,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
  response.json({ user: safeUser });
});

userRouter.patch("/me", requireAuth, async (request, response) => {
  const input = updateSchema.parse(request.body);
  let user;
  try {
    user = await prisma.user.update({
      where: { id: request.authUser!.id },
      data: input,
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw conflict("EMAIL_EXISTS", "A user with that email already exists");
    }
    throw error;
  }
  const safeUser = {
    id: user.id,
    fullName: user.fullName,
    phone: user.phone,
    email: user.email,
    role: user.role,
    phoneVerifiedAt: user.phoneVerifiedAt,
    status: user.status,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
  response.json({ user: safeUser });
});
