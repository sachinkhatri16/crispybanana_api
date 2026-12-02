import { useState, useEffect, useCallback } from 'react';

/**
 * Reusable React data-fetching hook coordinating async lifecycle states
 * (`data`, `loading`, `error`) and an optional immediate fetch on mount.
 */
export function useFetch(asyncFn, immediate = true) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(immediate);
  const [error, setError] = useState(null);

  // Memoize executor on `asyncFn` so `useEffect` and consumer `refetch` calls
  // receive a stable function reference across re-renders
  const execute = useCallback(
    async (...args) => {
      setLoading(true);
      setError(null);
      try {
        const response = await asyncFn(...args);
        setData(response);
        return response;
      } catch (err) {
        setError(err.message || 'Fetch failed');
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [asyncFn]
  );

  // Lifecycle trigger: automatically invoke `execute()` on mount or when `immediate`/`execute` updates
  useEffect(() => {
    if (immediate) {
      execute();
    }
  }, [execute, immediate]);

  return { data, loading, error, refetch: execute };
}

export default useFetch;

