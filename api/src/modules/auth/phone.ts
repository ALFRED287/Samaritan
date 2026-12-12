import { z } from "zod";

export function normalizePhone(input: string): string {
  const digits = input.replace(/[^\d+]/g, "");
  let national: string;

  if (digits.startsWith("+255")) national = digits.slice(4);
  else if (digits.startsWith("255")) national = digits.slice(3);
  else if (digits.startsWith("0")) national = digits.slice(1);
  else national = digits;

  const normalized = `+255${national}`;
  const result = z.string().regex(/^\+255[67]\d{8}$/).safeParse(normalized);
  if (!result.success) throw new Error("INVALID_PHONE");
  return normalized;
}
