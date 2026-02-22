import {
  createSearchParamsCache,
  parseAsString,
  parseAsArrayOf,
  parseAsIsoDateTime,
} from "nuqs/server";

/**
 * Server-side search params cache for the transactions page.
 *
 * Mirrors the parsers from src/lib/hooks/use-transaction-filters.ts
 * but uses the nuqs/server import path for SSR compatibility.
 *
 * datePreset is excluded — it's a UI convenience param.
 * The server only needs dateFrom/dateTo for query filtering.
 */
export const transactionSearchParamsCache = createSearchParamsCache({
  search: parseAsString.withDefault(""),
  accounts: parseAsArrayOf(parseAsString).withDefault([]),
  dateFrom: parseAsIsoDateTime,
  dateTo: parseAsIsoDateTime,
  categoryId: parseAsString.withDefault(""),
});
