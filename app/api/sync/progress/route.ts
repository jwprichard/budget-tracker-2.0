/**
 * Sync Progress SSE API Route
 *
 * GET /api/sync/progress
 *
 * Server-Sent Events (SSE) endpoint that streams real-time sync progress.
 * This endpoint executes the sync and streams progress events as they occur.
 *
 * Flow:
 * 1. Client connects to this endpoint (opens EventSource)
 * 2. Server checks if sync already running (409 if yes)
 * 3. Server starts sync via syncAllAccounts() async generator
 * 4. Server streams progress events in SSE format
 * 5. Connection closes when sync completes or errors
 *
 * SSE Format:
 * data: {"phase":"accounts","totalAccounts":3}\n\n
 * data: {"phase":"transactions","accountName":"Checking","transactionsFound":150}\n\n
 * data: {"phase":"complete"}\n\n
 *
 * Returns:
 * - 200 (streaming): SSE events during sync
 * - 409: Sync already in progress
 */

import { NextResponse } from "next/server";
import {
  syncAllAccounts,
  isSyncInProgress,
} from "@/src/services/sync/sync-service";
import { serializeBigInt } from "@/src/lib/json";

// Force dynamic rendering (disable Next.js caching)
export const dynamic = "force-dynamic";

export async function GET() {
  // Check if sync is already running
  if (isSyncInProgress()) {
    return NextResponse.json(
      { error: "Sync already in progress" },
      { status: 409 }
    );
  }

  // Create a readable stream for SSE
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      try {
        // Iterate through sync progress events
        for await (const progress of syncAllAccounts()) {
          // Serialize progress (handles BigInt values)
          const data = serializeBigInt(progress);

          // Format as SSE event
          const sseMessage = `data: ${data}\n\n`;

          // Send to client
          controller.enqueue(encoder.encode(sseMessage));
        }

        // Sync complete - close stream
        controller.close();
      } catch (error) {
        // Send error event before closing
        const errorMessage =
          error instanceof Error ? error.message : String(error);

        const errorEvent = serializeBigInt({
          phase: "error",
          error: errorMessage,
        });

        controller.enqueue(encoder.encode(`data: ${errorEvent}\n\n`));
        controller.close();
      }
    },
  });

  // Return SSE response with appropriate headers
  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
