import { useCallback, useEffect, useRef, useState } from "react";
import { useFocusEffect } from "expo-router";
import { ApiError } from "./client";

export interface Resource<T> {
  data: T | undefined;
  /** Why the last try failed. `data` keeps what an earlier try brought. */
  error: ApiError | undefined;
  /** Nothing to show yet, and a try is running. */
  loading: boolean;
  /** A pull to refresh is running. */
  refreshing: boolean;
  refresh: () => void;
  retry: () => void;
}

/** Loads something when the screen comes to the front, and again on `refresh` or `retry`. */
export function useResource<T>(load: () => Promise<T>): Resource<T> {
  const [data, setData] = useState<T>();
  const [error, setError] = useState<ApiError>();
  const [busy, setBusy] = useState<"first" | "pull" | "quiet" | null>("first");
  const latest = useRef(load);
  const turn = useRef(0);
  useEffect(() => {
    latest.current = load;
  });

  const run = useCallback((how: "first" | "pull" | "quiet") => {
    // Only the newest try counts, so a slow old answer cannot replace a newer one.
    const mine = ++turn.current;
    setBusy(how);
    latest.current().then(
      (value) => {
        if (mine !== turn.current) return;
        setData(() => value);
        setError(undefined);
        setBusy(null);
      },
      (reason: unknown) => {
        if (mine !== turn.current) return;
        setError(reason instanceof ApiError ? reason : new ApiError("unreadable"));
        setBusy(null);
      },
    );
  }, []);

  const seen = useRef(false);
  useFocusEffect(
    useCallback(() => {
      run(seen.current ? "quiet" : "first");
      seen.current = true;
      return () => {
        turn.current++;
      };
    }, [run]),
  );

  return {
    data,
    error,
    loading: data === undefined && busy !== null,
    refreshing: busy === "pull",
    refresh: () => run("pull"),
    retry: () => run("first"),
  };
}
