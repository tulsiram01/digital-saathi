import { z } from 'zod';

const email = z.string().trim().min(1, 'validation.required').email('validation.email');
const newPassword = z
  .string()
  .min(8, 'validation.password')
  .max(72, 'validation.passwordTooLong')
  .regex(/[A-Za-z]/, 'validation.password')
  .regex(/[0-9]/, 'validation.password');

export const signInSchema = z.object({ email, password: z.string().min(1, 'validation.required') });
export const signUpSchema = z.object({
  fullName: z.string().trim().min(2, 'validation.name').max(80, 'validation.name'),
  email,
  password: newPassword,
});
export const forgotPasswordSchema = z.object({ email });
export const resetPasswordSchema = z.object({ password: newPassword });

export type SignInValues = z.infer<typeof signInSchema>;
export type SignUpValues = z.infer<typeof signUpSchema>;
export type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;
