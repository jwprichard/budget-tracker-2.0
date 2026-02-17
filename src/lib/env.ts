import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.string().url(),
  AKAHU_APP_TOKEN: z.string().min(1, "AKAHU_APP_TOKEN is required"),
  AKAHU_USER_TOKEN: z.string().min(1, "AKAHU_USER_TOKEN is required"),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
});

export const env = envSchema.parse(process.env);
