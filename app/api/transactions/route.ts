/**
 * Transaction API Route
 *
 * GET /api/transactions - Cursor-paginated transaction list with search/filters
 */

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getTransactions, getTransactionSummary } from "@/src/services/transactions/transaction-query-service";
import { serializeBigInt } from "@/src/lib/json";

// Query parameter validation schema
const querySchema = z.object({
  cursor: z.string().optional(),
  pageSize: z.coerce.number().min(1).max(100).optional(),
  search: z.string().optional(),
  accountIds: z.string().optional(), // Comma-separated account IDs
  dateFrom: z.string().datetime().optional(),
  dateTo: z.string().datetime().optional(),
  transfersOnly: z.coerce.boolean().optional(),
  categoryId: z.string().optional(),
});

/**
 * GET /api/transactions
 *
 * Returns paginated transactions with search and filters.
 * Serializes BigInt values to strings for JSON compatibility.
 */
export async function GET(request: NextRequest) {
  try {
    // Parse and validate query parameters
    const { searchParams } = request.nextUrl;
    const rawParams = {
      cursor: searchParams.get("cursor") || undefined,
      pageSize: searchParams.get("pageSize") || undefined,
      search: searchParams.get("search") || undefined,
      accountIds: searchParams.get("accountIds") || undefined,
      dateFrom: searchParams.get("dateFrom") || undefined,
      dateTo: searchParams.get("dateTo") || undefined,
      transfersOnly: searchParams.get("transfersOnly") || undefined,
      categoryId: searchParams.get("categoryId") || undefined,
    };

    const validatedParams = querySchema.parse(rawParams);

    // Parse account IDs from comma-separated string
    const accountIds = validatedParams.accountIds
      ? validatedParams.accountIds.split(",").filter(Boolean)
      : undefined;

    // Parse date strings to Date objects
    const dateFrom = validatedParams.dateFrom
      ? new Date(validatedParams.dateFrom)
      : undefined;
    const dateTo = validatedParams.dateTo
      ? new Date(validatedParams.dateTo)
      : undefined;

    // Fetch transactions
    const result = await getTransactions({
      cursor: validatedParams.cursor,
      pageSize: validatedParams.pageSize,
      search: validatedParams.search,
      accountIds,
      dateFrom,
      dateTo,
      transfersOnly: validatedParams.transfersOnly,
      categoryId: validatedParams.categoryId,
    });

    // Fetch summary with same filters (only on initial fetch, not pagination)
    let summary = null;
    if (!validatedParams.cursor) {
      summary = await getTransactionSummary({
        search: validatedParams.search,
        accountIds,
        dateFrom,
        dateTo,
        transfersOnly: validatedParams.transfersOnly,
        categoryId: validatedParams.categoryId,
      });
    }

    // Combine results
    const response = {
      ...result,
      summary: summary ? {
        count: summary.count,
        totalInCents: Number(summary.totalInCents),
        totalOutCents: Number(summary.totalOutCents),
      } : undefined,
    };

    // Serialize BigInt values to strings
    const serialized = serializeBigInt(response);

    return new NextResponse(serialized, {
      status: 200,
      headers: {
        "Content-Type": "application/json",
      },
    });
  } catch (error) {
    // Handle validation errors
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          error: "Invalid query parameters",
          details: error.errors,
        },
        { status: 400 }
      );
    }

    // Handle other errors
    console.error("Transaction API error:", error);
    return NextResponse.json(
      {
        error: "Failed to fetch transactions",
        message: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
