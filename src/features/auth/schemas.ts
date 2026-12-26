import { z } from "zod";

const email = z.string().trim().pipe(z.email("Enter a full email address, such as name@example.com."));

// bcrypt reads only the first 72 bytes, so count bytes rather than characters.
const newPassword = z
  .string()
  .min(8, "Use at least 8 characters.")
  .refine((value) => new TextEncoder().encode(value).length <= 72, "Use at most 72 characters.");

export const displayName = z
  .string()
  .trim()
  .min(1, "Enter the name you want others to see.")
  .max(80, "Use at most 80 characters.");

export const signUpSchema = z.object({
  role: z.enum(["learner", "instructor"], "Choose how you'll use Learncairn."),
  displayName,
  email,
  password: newPassword,
});

export const logInSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password."),
});

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z
  .object({ password: newPassword, repeat: z.string() })
  .refine((value) => value.password === value.repeat, {
    path: ["repeat"],
    message: "The passwords don't match. Type the same one twice.",
  });
