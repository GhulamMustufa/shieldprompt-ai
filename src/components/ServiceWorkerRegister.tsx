"use client";

import { useEffect } from "react";

export function ServiceWorkerRegister() {
  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      "serviceWorker" in navigator &&
      window.location.protocol !== "file:"
    ) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Non-blocking: offline SW registration failed or unsupported
      });
    }
  }, []);

  return null;
}
