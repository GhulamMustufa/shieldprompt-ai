"use client";

import { useEffect, useRef, useState } from "react";
import { Download } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

type NavigatorWithInstall = Navigator & {
  install?: () => Promise<void>;
};

export function InstallPwaButton() {
  const [canInstall, setCanInstall] = useState(false);
  const [installing, setInstalling] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const deferredPromptRef = useRef<BeforeInstallPromptEvent | null>(null);
  const supportsWebInstallRef = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    // Hide automatically when already launched as an installed standalone app
    const isStandalone = window.matchMedia("(display-mode: standalone)").matches;
    if (isStandalone) return;

    const nav = navigator as NavigatorWithInstall;
    const hasNativeWebInstall = typeof nav.install === "function";
    supportsWebInstallRef.current = hasNativeWebInstall;

    if (hasNativeWebInstall) {
      setCanInstall(true);
    }

    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      deferredPromptRef.current = event as BeforeInstallPromptEvent;
      if (!supportsWebInstallRef.current) {
        setCanInstall(true);
      }
    };

    const onAppInstalled = () => {
      deferredPromptRef.current = null;
      setCanInstall(false);
      setStatusMessage("ShieldPrompt was installed.");
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    window.addEventListener("appinstalled", onAppInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    if (installing) return;
    setInstalling(true);

    try {
      const nav = navigator as NavigatorWithInstall;
      if (supportsWebInstallRef.current && typeof nav.install === "function") {
        // Call directly inside click handler to preserve transient user activation
        await nav.install();
        setStatusMessage("ShieldPrompt was installed or opened.");
        setCanInstall(false);
      } else if (deferredPromptRef.current) {
        // Discard single-use event before awaiting user choice
        const promptEvent = deferredPromptRef.current;
        deferredPromptRef.current = null;
        await promptEvent.prompt();
        const { outcome } = await promptEvent.userChoice;
        setStatusMessage(
          outcome === "accepted"
            ? "ShieldPrompt was installed."
            : "Installation canceled."
        );
        if (!deferredPromptRef.current) {
          setCanInstall(false);
        }
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        setStatusMessage("Installation was canceled or could not complete.");
      } else {
        setStatusMessage("Installation could not start.");
      }
    } finally {
      setInstalling(false);
    }
  };

  return (
    <>
      <button
        type="button"
        hidden={!canInstall}
        aria-disabled={installing ? "true" : undefined}
        onClick={handleInstallClick}
        title="Install ShieldPrompt Web App"
        aria-label="Install ShieldPrompt Web App"
        className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-sky-500/15 p-2 sm:px-2.5 sm:py-1.5 text-xs font-semibold text-sky-300 ring-1 ring-sky-500/35 transition hover:bg-sky-500/25"
      >
        <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span className="hidden sm:inline">Install App</span>
      </button>
      <span role="status" className="sr-only">
        {statusMessage}
      </span>
    </>
  );
}
