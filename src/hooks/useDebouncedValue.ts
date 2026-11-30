import { useEffect, useState } from 'react';

/**
 * Devolve o valor só depois de `delayMs` sem novas mudanças. O primeiro valor
 * sai na hora.
 */
export function useDebouncedValue<T>(value: T, delayMs: number) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}
