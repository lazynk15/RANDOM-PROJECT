import { useEffect, useState } from 'react';

/**
 * Like useState, but remembers the value in the browser's localStorage so
 * settings survive a page refresh. Wrapped in try/catch because storage can be
 * unavailable (private windows, blocked cookies) — the app must still work.
 */
export function usePersistentState(key, defaultValue) {
  const [value, setValue] = useState(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? { ...defaultValue, ...JSON.parse(raw) } : defaultValue;
    } catch {
      return defaultValue;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* storage unavailable — keep working in memory */
    }
  }, [key, value]);

  return [value, setValue];
}
