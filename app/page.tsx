import { auth } from "../src/lib/auth";
import Link from "next/link";

export default async function Home() {
  const session = await auth();

  return (
    <main>
      <h1>Budget Tracker</h1>
      <p>Foundation phase - infrastructure only</p>

      {/* v1 single-user mode: Manual sign-in link (no enforcement) */}
      {!session ? (
        <p>
          <Link href="/api/auth/signin">Sign in</Link> (auto-succeeds in v1)
        </p>
      ) : (
        <div>
          <p>Logged in as: {session.user?.name || session.user?.email}</p>
          <p>
            <Link href="/api/auth/signout">Sign out</Link>
          </p>
        </div>
      )}
    </main>
  );
}
