import { useCallback, useState } from 'react';

/**
 * Spinner state for pull-to-refresh. Tracks only refreshes the user started,
 * so background refetches never pop the spinner on their own.
 */
export function usePullToRefresh(refresh: () => Promise<unknown>) {
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refresh();
    } finally {
      setRefreshing(false);
    }
  }, [refresh]);

  return { refreshing, onRefresh };
}
