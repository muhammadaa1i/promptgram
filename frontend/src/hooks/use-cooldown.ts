import { useCallback, useEffect, useState } from "react";

/** A countdown in whole seconds. `start(n)` begins it; `left` reaches 0. */
export function useCooldown() {
  const [left, setLeft] = useState(0);

  useEffect(() => {
    if (left <= 0) return;
    const timer = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [left]);

  const start = useCallback((seconds: number) => setLeft(seconds), []);
  return { left, start };
}
