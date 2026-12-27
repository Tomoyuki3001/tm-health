"use client";

import { useEffect, useRef } from "react";

/** Tells the server the visitor's time zone, so that "today" is their today. */
export function TimeZone() {
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (input.current) input.current.value = Intl.DateTimeFormat().resolvedOptions().timeZone;
  }, []);
  return <input ref={input} type="hidden" name="tz" />;
}
