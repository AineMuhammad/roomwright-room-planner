import { z } from "zod";

export const emailSchema = z.email("Enter a valid email address").max(254).transform((e) => e.toLowerCase());
export const passwordSchema = z.string().min(8, "Use at least 8 characters").max(200);

export const signInSchema = z.object({ email: emailSchema, password: z.string().min(1).max(200) });

export const signUpSchema = z.object({
  name: z.string().trim().min(1, "Enter your name").max(80),
  email: emailSchema,
  password: passwordSchema,
});

export const designIdSchema = z.uuid();
export const designNameSchema = z.string().trim().min(1, "Give the design a name").max(80);
export const unitSchema = z.enum(["metric", "imperial"]);
