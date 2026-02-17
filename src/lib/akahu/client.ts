import { AkahuClient } from "akahu";
import { env } from "../env";

/**
 * Akahu SDK Client Factory
 *
 * Creates an authenticated Akahu client using app token from environment.
 * Single-app mode: User token is passed to individual API methods (v1 single-user).
 *
 * @returns Configured AkahuClient instance
 */
export function getAkahuClient(): AkahuClient {
  return new AkahuClient({
    appToken: env.AKAHU_APP_TOKEN,
  });
}

/**
 * Get the user token for API calls
 * In v1 single-user mode, this returns the static user token from env.
 * In future multi-user: this would fetch per-user token from database.
 */
export function getUserToken(): string {
  return env.AKAHU_USER_TOKEN;
}
