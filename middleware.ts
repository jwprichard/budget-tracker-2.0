import { auth } from "./src/lib/auth";

/**
 * NextAuth Middleware
 *
 * This middleware runs on every request to make session available via req.auth.
 *
 * v1 single-user mode: No authentication enforcement at middleware level.
 * Session creation is handled by individual routes/components calling signIn().
 *
 * For future multi-user: Add authentication enforcement here (redirect to login
 * if !req.auth for protected routes).
 */
export default auth((req) => {
  // v1: Just pass through all requests
  // Session is available via req.auth if user has signed in
  // Individual routes can call signIn() to create session if needed
});

/**
 * Middleware Configuration
 *
 * Run on all routes except:
 * - /api/auth/* (NextAuth endpoints)
 * - /_next/static/* (Next.js static files)
 * - /_next/image/* (Next.js image optimization)
 * - /favicon.ico (site icon)
 */
export const config = {
  matcher: ["/((?!api/auth|_next/static|_next/image|favicon.ico).*)"],
};
