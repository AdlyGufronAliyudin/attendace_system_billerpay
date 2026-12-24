"use client";

import { useEffect, useRef, useState } from "react";

export function useDebouncedValue(value: string, onSettled?: () => void, delay = 300) {
  const [debounced, setDebounced] = useState("");
  const callback = useRef(onSettled);

  useEffect(() => {
    callback.current = onSettled;
  });

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebounced(value.trim());
      callback.current?.();
    }, delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}
