import { useCallback, useEffect, useState } from 'react';
import { getErrorMessage } from '../api/client.js';

/** Loads `fetcher(params)` whenever params change. `fetcher` must be a stable function (e.g. adminApi.users). */
export function usePagedList(fetcher, params) {
  const key = JSON.stringify(params);
  const [state, setState] = useState({ data: null, loading: true, error: '' });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setState((s) => ({ ...s, loading: true, error: '' }));
    fetcher(JSON.parse(key))
      .then((data) => !cancelled && setState({ data, loading: false, error: '' }))
      .catch((err) => !cancelled && setState((s) => ({ ...s, loading: false, error: getErrorMessage(err) })));
    return () => {
      cancelled = true;
    };
  }, [key, tick, fetcher]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { ...state, reload };
}

export function useDebounced(value, delay = 350) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return debounced;
}
