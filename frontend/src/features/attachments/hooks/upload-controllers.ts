import { useEffect, useRef } from "react";

/** One AbortController per upload on its way, found by the file's key.
 *  What is still running is aborted when the screen is left. */
export function useUploadControllers() {
  const running = useRef(new Map<number, AbortController>());

  useEffect(() => {
    const controllers = running.current;
    return () => controllers.forEach((controller) => controller.abort());
  }, []);

  return {
    /** Start tracking an upload; its signal goes to the request. */
    begin(key: number): AbortSignal {
      const controller = new AbortController();
      running.current.set(key, controller);
      return controller.signal;
    },
    finish(key: number): void {
      running.current.delete(key);
    },
    cancel(key: number): void {
      running.current.get(key)?.abort();
    },
  };
}
