"use client";

import { useQuery } from "@tanstack/react-query";
import { isFortyKdcLookupEnabled } from "./unit-lookup";
import { loadUnitPointsResolver } from "./unit-points";

/**
 * The 40kdc points resolver, loaded lazily (the dataset is a large chunk)
 * and kept for the whole session. `data` stays undefined while it loads,
 * when it failed, or when the integration is disabled.
 */
export function useUnitPointsResolver(enabled = true) {
  const active = enabled && isFortyKdcLookupEnabled();
  const query = useQuery({
    queryKey: ["40kdc", "points-resolver"],
    queryFn: loadUnitPointsResolver,
    enabled: active,
    staleTime: Infinity,
    gcTime: Infinity,
    // The resolver holds functions/maps: never deep-compare or clone it.
    structuralSharing: false,
    retry: 1,
  });
  return {
    resolver: query.data ?? undefined,
    isLoading: active && query.isPending,
    isError: active && query.isError,
  };
}
