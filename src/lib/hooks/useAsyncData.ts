"use client";

import { useCallback, useEffect, useState } from "react";

// Fetches from Supabase on mount and whenever a dep changes — real network
// I/O, so an effect + setState is the correct tool here (unlike the old
// localStorage era, this isn't mirroring a synchronously-available value).
// Call `refresh()` after a mutation to refetch.
export function useAsyncData<T>(
  fetcher: () => Promise<T>,
  deps: React.DependencyList,
  initial: T
): { data: T; loading: boolean; refresh: () => void } {
  const [data, setData] = useState<T>(initial);
  const [loading, setLoading] = useState(true);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let active = true;
    // Flips synchronously so the UI shows "loading" from the first render
    // after a dep change, not one render behind it once the fetch settles.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true);
    fetcher()
      .then((result) => {
        if (active) {
          setData(result);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, version]);

  const refresh = useCallback(() => setVersion((v) => v + 1), []);

  return { data, loading, refresh };
}
