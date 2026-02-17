import { handlers } from "../../../../src/lib/auth";

/**
 * NextAuth v5 Route Handlers
 *
 * Exports GET and POST handlers for /api/auth/* endpoints.
 * These endpoints handle sign-in, sign-out, session retrieval, etc.
 *
 * In v1, the Credentials provider auto-authenticates all requests.
 */
export const { GET, POST } = handlers;
