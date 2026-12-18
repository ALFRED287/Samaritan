import { API_URL } from '../config';

export class ApiError extends Error {
  constructor(
    public code: string,
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

const friendly: Record<string, string> = {
  INVALID_CREDENTIALS: 'Incorrect phone number or password.',
  USER_EXISTS: 'An account with this phone number or email already exists.',
  INVALID_PHONE: 'Enter a valid phone number.',
  INVALID_OTP: 'That code is invalid or has expired.',
  OTP_COOLDOWN: 'Please wait a minute before requesting another code.',
  OTP_ATTEMPTS_EXCEEDED: 'Too many attempts. Request a new code.',
  RATE_LIMITED: 'Too many attempts. Please try again in a few minutes.',
  ACCOUNT_SUSPENDED: 'This account is suspended.',
  NETWORK: "Can't reach the server. Check your connection and try again.",
};

export async function request<T>(path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body ?? {}),
    });
  } catch {
    throw new ApiError('NETWORK', friendly.NETWORK, 0);
  }

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const code: string = data?.error?.code ?? 'UNKNOWN';
    throw new ApiError(
      code,
      friendly[code] ?? data?.error?.message ?? 'Something went wrong. Please try again.',
      res.status,
    );
  }
  return data as T;
}
