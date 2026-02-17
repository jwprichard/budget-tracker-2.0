"use server";

import { signIn } from "./auth";

/**
 * Auto-login action for v1 single-user mode
 *
 * This server action creates a session using the Credentials provider.
 * Since authorize() always returns a default user, this effectively auto-logs
 * in any user without requiring credentials.
 *
 * Call this from client components on mount to ensure user has a session.
 */
export async function autoLogin() {
  try {
    await signIn("credentials", { redirectTo: "/" });
  } catch (error) {
    // SignIn throws NEXT_REDIRECT which Next.js handles
    // This is expected behavior, not an error
    throw error;
  }
}
