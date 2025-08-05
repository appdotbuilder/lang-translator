
import { z } from 'zod';

// User schema
export const userSchema = z.object({
  id: z.number(),
  email: z.string().email(),
  password_hash: z.string(),
  first_name: z.string(),
  last_name: z.string(),
  created_at: z.coerce.date(),
  last_login: z.coerce.date().nullable()
});

export type User = z.infer<typeof userSchema>;

// User registration input schema
export const registerUserInputSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  first_name: z.string().min(1),
  last_name: z.string().min(1)
});

export type RegisterUserInput = z.infer<typeof registerUserInputSchema>;

// User login input schema
export const loginUserInputSchema = z.object({
  email: z.string().email(),
  password: z.string()
});

export type LoginUserInput = z.infer<typeof loginUserInputSchema>;

// Translation schema
export const translationSchema = z.object({
  id: z.number(),
  user_id: z.number(),
  source_language: z.string(),
  target_language: z.string(),
  source_text: z.string(),
  translated_text: z.string(),
  created_at: z.coerce.date()
});

export type Translation = z.infer<typeof translationSchema>;

// Translation request input schema
export const translateTextInputSchema = z.object({
  source_language: z.string(),
  target_language: z.string(),
  source_text: z.string().min(1)
});

export type TranslateTextInput = z.infer<typeof translateTextInputSchema>;

// Language schema
export const languageSchema = z.object({
  code: z.string(),
  name: z.string(),
  native_name: z.string()
});

export type Language = z.infer<typeof languageSchema>;

// User session schema
export const userSessionSchema = z.object({
  id: z.string(),
  user_id: z.number(),
  expires_at: z.coerce.date(),
  created_at: z.coerce.date()
});

export type UserSession = z.infer<typeof userSessionSchema>;

// Dashboard statistics schema
export const dashboardStatsSchema = z.object({
  total_users: z.number(),
  total_translations: z.number(),
  active_users_today: z.number(),
  translations_today: z.number()
});

export type DashboardStats = z.infer<typeof dashboardStatsSchema>;

// Authentication response schema
export const authResponseSchema = z.object({
  user: userSchema.omit({ password_hash: true }),
  session_id: z.string()
});

export type AuthResponse = z.infer<typeof authResponseSchema>;
