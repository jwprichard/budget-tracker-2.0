import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";

/**
 * NextAuth v5 Configuration
 *
 * v1: Auto-login for single user. v2: Replace Credentials with real authentication (OAuth, email/password).
 *
 * In v1, the Credentials provider always returns a default user without requiring
 * any actual credentials. This provides authentication scaffolding that can be
 * extended to multi-user in the future without rewriting auth flows.
 *
 * The middleware (middleware.ts) automatically creates sessions for unauthenticated
 * requests, eliminating the need for a login form.
 */
export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Credentials({
      credentials: {}, // No credentials needed for auto-login
      authorize: async () => {
        // v1: Always return default user (no authentication)
        // This is scaffolding for future multi-user
        return {
          id: "default-user",
          email: "user@localhost",
          name: "Default User",
        };
      },
    }),
  ],
  pages: {
    signIn: "/", // Redirect to home instead of auth page
  },
  callbacks: {
    async session({ session, token }) {
      // Attach user ID to session for future use
      if (token.sub) {
        session.user.id = token.sub;
      }
      return session;
    },
  },
});
