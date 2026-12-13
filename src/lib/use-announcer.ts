"use client";
import { useCallback, useState } from "react";

/**
 * Text for a polite live region. Saying the same message twice adds or drops
 * a trailing no-break space, so screen readers read it again.
 */
export function useAnnouncer(): [string, (message: string) => void] {
  const [message, setMessage] = useState("");
  const announce = useCallback((text: string) => {
    setMessage((previous) => (previous === text ? `${text} ` : text));
  }, []);
  return [message, announce];
}
