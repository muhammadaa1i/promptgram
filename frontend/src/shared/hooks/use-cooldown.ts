import { useCallback, useEffect, useState } from "react";

/** A countdown in whole seconds. `start(n)` begins it; `left` reaches 0.
 *  `initial` is where it begins when the component first appears. */
export function useCooldown(initial = 0) {
  const [left, setLeft] = useState(initial);

  useEffect(() => {
    if (left <= 0) return;
    const timer = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [left]);

  const start = useCallback((seconds: number) => setLeft(seconds), []);
  return { left, start };
}
