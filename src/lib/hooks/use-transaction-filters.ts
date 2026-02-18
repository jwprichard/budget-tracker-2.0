"use client";

import { useQueryStates, parseAsString, parseAsArrayOf, parseAsIsoDateTime } from "nuqs";

export function useTransactionFilters() {
  const [filters, setFilters] = useQueryStates(
    {
      search: parseAsString.withDefault(""),
      accounts: parseAsArrayOf(parseAsString).withDefault([]),
      dateFrom: parseAsIsoDateTime,
      dateTo: parseAsIsoDateTime,
      datePreset: parseAsString.withDefault(""),
    },
    {
      history: "replace",
      throttleMs: 300,
    }
  );

  const clearFilters = () => {
    setFilters({
      search: "",
      accounts: [],
      dateFrom: null,
      dateTo: null,
      datePreset: "",
    });
  };

  const hasActiveFilters =
    filters.search !== "" ||
    filters.accounts.length > 0 ||
    filters.dateFrom !== null ||
    filters.dateTo !== null;

  return {
    filters,
    setFilters,
    clearFilters,
    hasActiveFilters,
  };
}
