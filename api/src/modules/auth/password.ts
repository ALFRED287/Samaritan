import argon2 from "argon2";
import { z } from "zod";

export const passwordSchema = z
  .string()
  .min(8)
  .regex(/[A-Za-z]/)
  .regex(/\d/)
  .max(128);

export const hashPassword = (password: string) => argon2.hash(password);
export const verifyPassword = (hash: string, password: string) =>
  argon2.verify(hash, password);
