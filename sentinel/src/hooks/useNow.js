import { useEffect, useState } from 'react';

/** Re-renders the calling component every `intervalMs` so "12s ago" stays fresh. */
export function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id); // cleanup: stop the timer when the component unmounts
  }, [intervalMs]);
  return now;
}
