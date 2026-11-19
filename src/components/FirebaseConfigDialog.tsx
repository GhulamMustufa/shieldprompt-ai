"use client";

import { useEffect, useId, useRef, useState } from "react";
import { X, CheckCircle2, Flame, ShieldCheck } from "lucide-react";
import {
  DEFAULT_CLOUD_MODEL,
  getStoredFirebaseConfig,
  saveFirebaseConfig,
  type RuntimeFirebaseConfig,
} from "@/lib/firebase-ai-client";

interface FirebaseConfigDialogProps {
  open: boolean;
  onClose: () => void;
  onSaved: (connected: boolean) => void;
}

export function FirebaseConfigDialog({
  open,
  onClose,
  onSaved,
}: FirebaseConfigDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  const [apiKey, setApiKey] = useState("");
  const [projectId, setProjectId] = useState("");
  const [appId, setAppId] = useState("");
  const [authDomain, setAuthDomain] = useState("");
  const [cloudModel, setCloudModel] = useState(DEFAULT_CLOUD_MODEL);
  const [recaptchaKey, setRecaptchaKey] = useState("");

  useEffect(() => {
    const existing = getStoredFirebaseConfig();
    if (existing) {
      setApiKey(existing.apiKey || "");
      setProjectId(existing.projectId || "");
      setAppId(existing.appId || "");
      setAuthDomain(existing.authDomain || "");
      setCloudModel(existing.cloudModel || DEFAULT_CLOUD_MODEL);
      setRecaptchaKey(existing.recaptchaEnterpriseKey || "");
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Handle native close event + light-dismiss fallback when `closedBy` is unsupported
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = "";
      onClose();
    };

    dialog.addEventListener("close", handleClose);

    let cleanupPointerFallback: (() => void) | undefined;
    if (
      typeof HTMLDialogElement !== "undefined" &&
      !("closedBy" in HTMLDialogElement.prototype)
    ) {
      let pressedOutside = false;
      const isOutside = (e: PointerEvent) => {
        const rect = dialog.getBoundingClientRect();
        return (
          e.clientX < rect.left ||
          e.clientX > rect.right ||
          e.clientY < rect.top ||
          e.clientY > rect.bottom
        );
      };
      const onPointerDown = (e: PointerEvent) => {
        pressedOutside = isOutside(e);
      };
      const onPointerUp = (e: PointerEvent) => {
        if (pressedOutside && isOutside(e)) {
          dialog.close();
        }
      };
      dialog.addEventListener("pointerdown", onPointerDown);
      dialog.addEventListener("pointerup", onPointerUp);
      cleanupPointerFallback = () => {
        dialog.removeEventListener("pointerdown", onPointerDown);
        dialog.removeEventListener("pointerup", onPointerUp);
      };
    }

    return () => {
      dialog.removeEventListener("close", handleClose);
      cleanupPointerFallback?.();
    };
  }, [onClose]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned: RuntimeFirebaseConfig = {
      apiKey: apiKey.trim(),
      projectId: projectId.trim(),
      appId: appId.trim(),
      authDomain:
        authDomain.trim() || `${projectId.trim()}.firebaseapp.com`,
      cloudModel: cloudModel.trim() || DEFAULT_CLOUD_MODEL,
      recaptchaEnterpriseKey: recaptchaKey.trim() || undefined,
    };

    if (cleaned.apiKey && cleaned.projectId && cleaned.appId) {
      saveFirebaseConfig(cleaned);
      onSaved(true);
      dialogRef.current?.close();
    }
  };

  const handleDisconnect = () => {
    saveFirebaseConfig(null);
    setApiKey("");
    setProjectId("");
    setAppId("");
    setAuthDomain("");
    setRecaptchaKey("");
    onSaved(false);
    dialogRef.current?.close();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: "any" } as Record<string, string>)}
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl border border-slate-700/80 bg-slate-900 p-0 text-slate-100 shadow-2xl"
    >
      <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3.5 sm:px-6 sm:py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-400">
            <Flame className="h-4 w-4" />
          </div>
          <div>
            <h2 id={titleId} className="text-sm sm:text-base font-semibold text-white">
              Connect Live Firebase AI Logic
            </h2>
            <p className="text-xs text-slate-400">
              Stored only in your browser. Optional — demo works right away.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close Firebase setup"
          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white shrink-0"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <form onSubmit={handleSave} className="space-y-4 px-4 py-4 sm:px-6 sm:py-5">
        <div className="rounded-xl border border-sky-500/20 bg-sky-500/5 p-3 text-xs leading-relaxed text-sky-200">
          Copy your web app keys from{" "}
          <span className="font-semibold text-white">
            Firebase Console &rarr; Project Settings
          </span>
          . Enable Gemini Developer API under Firebase AI Logic.
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="block space-y-1">
            <span className="text-xs font-medium text-slate-300">
              Firebase API Key *
            </span>
            <input
              type="text"
              required
              autoFocus
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="AIzaSy..."
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-slate-300">
              Project ID *
            </span>
            <input
              type="text"
              required
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              placeholder="my-hybrid-ai-app"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="block space-y-1">
            <span className="text-xs font-medium text-slate-300">
              App ID *
            </span>
            <input
              type="text"
              required
              value={appId}
              onChange={(e) => setAppId(e.target.value)}
              placeholder="1:123456:web:abc..."
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-slate-300">
              Cloud Fallback Model
            </span>
            <input
              type="text"
              value={cloudModel}
              onChange={(e) => setCloudModel(e.target.value)}
              placeholder={DEFAULT_CLOUD_MODEL}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
            />
          </label>
        </div>

        <label className="block space-y-1">
          <span className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            App Check reCAPTCHA Enterprise Key (Optional)
          </span>
          <input
            type="text"
            value={recaptchaKey}
            onChange={(e) => setRecaptchaKey(e.target.value)}
            placeholder="6Le... (protects your Firebase AI quota)"
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
          />
        </label>

        <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 border-t border-slate-800 pt-4">
          <button
            type="button"
            onClick={handleDisconnect}
            className="text-xs font-medium text-slate-400 transition hover:text-rose-400 text-center sm:text-left"
          >
            Use Demo Mode Instead
          </button>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className="rounded-lg border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-300 transition hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-sky-400"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Save &amp; Enable Live AI
            </button>
          </div>
        </div>
      </form>
    </dialog>
  );
}
