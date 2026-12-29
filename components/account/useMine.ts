"use client";

import { useEffect, useState } from "react";

/** Loads something of the customer. "load" must stay the same function while it reads the same thing. */
export const useMine = <Value>(load: () => Promise<Value>) => {
  const [value, setValue] = useState<Value | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const [round, setRound] = useState(0);

  useEffect(() => {
    let isWanted = true;
    load().then(
      (found) => {
        if (!isWanted) return;
        setValue(found);
        setHasFailed(false);
      },
      () => isWanted && setHasFailed(true)
    );
    return () => {
      isWanted = false;
    };
  }, [load, round]);

  return { value, hasFailed, reload: () => setRound((count) => count + 1) };
};
