import { useCallback, useEffect, useRef, useState } from 'react';

/** idle становится true через ms без вызова reset(). */
export function useIdle(ms: number, deps: unknown[] = []): { idle: boolean; reset: () => void } {
  const [idle, setIdle] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const reset = useCallback(() => {
    setIdle(false);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setIdle(true), ms);
  }, [ms]);
  useEffect(() => {
    reset();
    return () => clearTimeout(timer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reset, ...deps]);
  return { idle, reset };
}
