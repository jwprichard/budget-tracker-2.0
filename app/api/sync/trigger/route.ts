/**
 * Sync Trigger API Route
 *
 * POST /api/sync/trigger
 *
 * Checks if sync is available (not already running).
 * The actual sync execution happens when client connects to /api/sync/progress.
 *
 * This separation allows UI to:
 * 1. Call POST /api/sync/trigger to check availability
 * 2. Open EventSource to GET /api/sync/progress to execute and stream
 *
 * Returns:
 * - 200: Sync available, client should connect to /api/sync/progress
 * - 409: Sync already in progress
 */

import { NextResponse } from "next/server";
import { isSyncInProgress } from "@/src/services/sync/sync-service";

export async function POST() {
  // Check if sync is already running
  if (isSyncInProgress()) {
    return NextResponse.json(
      { error: "Sync already in progress" },
      { status: 409 }
    );
  }

  // Sync available - client should connect to /api/sync/progress to start
  return NextResponse.json(
    { message: "Sync triggered. Connect to /api/sync/progress for updates." },
    { status: 200 }
  );
}
