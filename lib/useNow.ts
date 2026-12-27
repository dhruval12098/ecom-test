import { useEffect, useState } from "react";

/** The time, renewed every so many milliseconds. It is null until the page runs in the browser. */
export const useNow = (every: number): Date | null => {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const renew = () => setNow(new Date());
    const first = setTimeout(renew);
    const timer = setInterval(renew, every);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [every]);
  return now;
};
