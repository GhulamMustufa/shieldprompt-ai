"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Shield,
  ShieldCheck,
  Cpu,
  Cloud,
  Wifi,
  WifiOff,
  Lock,
  Eye,
  EyeOff,
  Sparkles,
  FileText,
  ImagePlus,
  Copy,
  Check,
  Flame,
  AlertTriangle,
  CheckCircle2,
  Presentation,
  History,
  Trash2,
  ChevronRight,
  Code2,
} from "lucide-react";
import {
  maskSensitiveData,
  restoreSensitiveDataSafe,
  verifyPrivacyBeforeCloud,
} from "@/lib/privacy-vault";
import { SAMPLE_DOCUMENTS } from "@/lib/sample-documents";
import {
  decideHybridRoute,
  type HybridTaskType,
  type UserRoutingPreference,
} from "@/lib/hybrid-router";
import {
  checkOnDeviceModelAvailability,
  executeHybridAnalysis,
  getStoredFirebaseConfig,
  initializeOnDeviceNanoModel,
  MAX_IMAGE_BYTES,
  MAX_TEXT_INPUT_CHARS,
  ON_DEVICE_IMAGE_MIME_TYPES,
  type OnDeviceAvailability,
} from "@/lib/firebase-ai-client";
import type { HybridAnalysisResult } from "@/lib/local-hybrid-fallback";
import {
  buildSafeCloudPayload,
  clearAuditHistory,
  computeSessionStats,
  deleteAuditHistoryRecord,
  loadAuditHistory,
  saveAuditHistoryRecord,
  type SavedAuditRecord,
} from "@/lib/local-history";
import { FirebaseConfigDialog } from "@/components/FirebaseConfigDialog";
import { InstallPwaButton } from "@/components/InstallPwaButton";

export default function ShieldPromptDashboard() {
  const [rawText, setRawText] = useState(SAMPLE_DOCUMENTS[0].content);
  const [selectedPresetId, setSelectedPresetId] = useState(
    SAMPLE_DOCUMENTS[0].id
  );
  const [routingPreference, setRoutingPreference] =
    useState<UserRoutingPreference>("auto");
  const [simulateOffline, setSimulateOffline] = useState(false);
  const [browserOnline, setBrowserOnline] = useState(true);
  const [firebaseConnected, setFirebaseConnected] = useState(false);
  const [configModalOpen, setConfigModalOpen] = useState(false);

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [imageValidationError, setImageValidationError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [customSecrets, setCustomSecrets] = useState<string[]>([]);
  const [nanoAvailability, setNanoAvailability] =
    useState<OnDeviceAvailability>("unavailable");
  const [nanoDownloadProgress, setNanoDownloadProgress] = useState<number | null>(null);
  const [nanoInitError, setNanoInitError] = useState<string | null>(null);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [streamChars, setStreamChars] = useState(0);
  const [activeTask, setActiveTask] = useState<HybridTaskType>("deep_audit");
  const [result, setResult] = useState<HybridAnalysisResult | null>(null);
  const [viewingHistoryRecord, setViewingHistoryRecord] = useState(false);
  const [showRestoredNames, setShowRestoredNames] = useState(true);
  const [copiedReply, setCopiedReply] = useState(false);
  const [history, setHistory] = useState<SavedAuditRecord[]>([]);
  const [mobilePanel, setMobilePanel] = useState<"input" | "masked">("input");

  useEffect(() => {
    setBrowserOnline(navigator.onLine);
    setFirebaseConnected(Boolean(getStoredFirebaseConfig()));
    setHistory(loadAuditHistory());
    checkOnDeviceModelAvailability().then(setNanoAvailability);

    const onOnline = () => setBrowserOnline(true);
    const onOffline = () => setBrowserOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    };
  }, [imagePreviewUrl]);

  const sessionStats = useMemo(() => computeSessionStats(history), [history]);

  const isOnline = browserOnline && !simulateOffline;
  const hasOnDeviceModel = nanoAvailability === "available";

  // Stage 1 runs 100% locally in memory (multi-layer regex + user-reviewed custom secrets)
  const maskResult = useMemo(
    () => maskSensitiveData(rawText, { customSecrets }),
    [rawText, customSecrets]
  );

  const activeRoute = useMemo(
    () =>
      decideHybridRoute({
        task: imageFile ? "multimodal_scan" : activeTask,
        preference: routingPreference,
        isOnline,
        hasOnDeviceModel,
        hasImageAttachment: Boolean(imageFile),
      }),
    [activeTask, routingPreference, isOnline, hasOnDeviceModel, imageFile]
  );

  const cloudPrivacyGate = useMemo(
    () =>
      verifyPrivacyBeforeCloud({
        maskedText: maskResult.maskedText,
        secrets: maskResult.secrets,
        hasUnredactedImage: Boolean(imageFile),
        targetIsCloud: activeRoute.firebaseMode !== "ONLY_ON_DEVICE",
      }),
    [maskResult.maskedText, maskResult.secrets, imageFile, activeRoute.firebaseMode]
  );

  const handleSelectPreset = (id: string) => {
    const preset = SAMPLE_DOCUMENTS.find((d) => d.id === id);
    if (!preset) return;
    setSelectedPresetId(id);
    setRawText(preset.content);
    setCustomSecrets([]);
    setResult(null);
    setViewingHistoryRecord(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageValidationError(null);

    if (file.size > MAX_IMAGE_BYTES) {
      setImageValidationError(
        "Image exceeds 10 MB limit. Choose a smaller JPEG or PNG file."
      );
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    if (!ON_DEVICE_IMAGE_MIME_TYPES.has(file.type)) {
      setImageValidationError(
        "Only JPEG and PNG are supported for strictly On-Device Gemini Nano analysis (cloud image uploads are disabled)."
      );
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    setImageFile(file);
    const url = URL.createObjectURL(file);
    setImagePreviewUrl(url);
  };

  const clearImage = () => {
    if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    setImageFile(null);
    setImagePreviewUrl(null);
    setImageValidationError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleInitializeNano = async () => {
    setNanoInitError(null);
    setNanoDownloadProgress(0);
    try {
      const nextStatus = await initializeOnDeviceNanoModel(
        (progress) => setNanoDownloadProgress(Math.round(progress * 100)),
        Boolean(imageFile)
      );
      setNanoAvailability(nextStatus);
      if (nextStatus !== "available") {
        setNanoInitError(
          `Chrome Gemini Nano status: ${nextStatus}. Ensure Prompt API flags are enabled in Desktop Chrome.`
        );
      }
    } catch {
      setNanoInitError(
        "Could not initialize Chrome Gemini Nano. Check chrome://on-device-internals."
      );
    } finally {
      setNanoDownloadProgress(null);
    }
  };

  const handleApproveUncertain = (value: string) => {
    setCustomSecrets((prev) =>
      prev.some((item) => item.toLowerCase() === value.toLowerCase())
        ? prev
        : [...prev, value]
    );
  };

  const runAnalysis = async (task: "quick_summary" | "deep_audit") => {
    if (!rawText.trim() && !imageFile) return;

    const effectiveTask = imageFile ? "multimodal_scan" : task;
    setActiveTask(effectiveTask);
    setIsAnalyzing(true);
    setStreamChars(0);
    setViewingHistoryRecord(false);

    const latestAvailability = await checkOnDeviceModelAvailability(
      Boolean(imageFile)
    );
    setNanoAvailability(latestAvailability);

    const route = decideHybridRoute({
      task: effectiveTask,
      preference: routingPreference,
      isOnline,
      hasOnDeviceModel: latestAvailability === "available",
      hasImageAttachment: Boolean(imageFile),
    });

    const output = await executeHybridAnalysis({
      maskedText: maskResult.maskedText,
      secrets: maskResult.secrets,
      task: effectiveTask,
      firebaseMode: route.firebaseMode,
      isOnline,
      imageFile,
      onStreamChunk: (partial) => setStreamChars(partial.length),
    });

    setResult(output);
    const presetTitle =
      SAMPLE_DOCUMENTS.find((d) => d.id === selectedPresetId)?.title ||
      "Custom Document";
    const safePreview = cloudPrivacyGate.passed
      ? maskResult.maskedText.slice(0, 120)
      : "[Preview omitted — privacy verification blocked]";
    const updatedHistory = saveAuditHistoryRecord({
      id: `${Date.now()}`,
      title: imageFile ? `${presetTitle} + Image` : presetTitle,
      createdAt: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
      maskedPreview: safePreview,
      secretsHidden: maskResult.secrets.length,
      bytesProtected: maskResult.bytesProtected,
      cloudCostSavedUsd:
        output.engineUsed === "ON_DEVICE" ? route.cloudCostSavedUsd : 0,
      result: output,
    });
    setHistory(updatedHistory);
    setIsAnalyzing(false);
  };

  const cloudPayloadProof = useMemo(
    () =>
      buildSafeCloudPayload({
        inferenceMode: activeRoute.firebaseMode,
        maskedText: maskResult.maskedText,
        secretsRedactedLocally: maskResult.secrets.length,
        hasMultimodalImage: Boolean(imageFile),
        privacyGatePassed: cloudPrivacyGate.passed,
        rawPiiBytesDetected: cloudPrivacyGate.rawPiiBytesDetected,
        privacyViolations: cloudPrivacyGate.violations,
      }),
    [
      activeRoute.firebaseMode,
      maskResult.maskedText,
      maskResult.secrets.length,
      imageFile,
      cloudPrivacyGate.passed,
      cloudPrivacyGate.rawPiiBytesDetected,
      cloudPrivacyGate.violations,
    ]
  );

  // Never cross-contaminate historical records with the currently edited document's vault
  const canRestoreCurrentVault = showRestoredNames && !viewingHistoryRecord;

  const formatOutput = (text: string) =>
    canRestoreCurrentVault
      ? restoreSensitiveDataSafe(text, maskResult, { context: "display" }).text
      : text;

  const safeReplyRestore = useMemo(() => {
    if (!result) {
      return { text: "", restoredTokens: [], blockedTokens: [], unknownTokens: [] };
    }
    if (!canRestoreCurrentVault) {
      return {
        text: result.safeReplyDraft,
        restoredTokens: [],
        blockedTokens: [],
        unknownTokens: [],
      };
    }
    return restoreSensitiveDataSafe(result.safeReplyDraft, maskResult, {
      context: "outbound_reply",
    });
  }, [result, canRestoreCurrentVault, maskResult]);

  const handleCopyReply = async () => {
    if (!result) return;
    await navigator.clipboard.writeText(safeReplyRestore.text);
    setCopiedReply(true);
    setTimeout(() => setCopiedReply(false), 1800);
  };

  return (
    <div className="min-h-dvh bg-[#090d16] text-slate-100">
      {/* COMPACT TOP BAR (Safe-Area Aware) */}
      <header className="safe-top-header sticky top-0 z-30 border-b border-slate-800/80 bg-[#090d16]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2.5 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400 ring-1 ring-sky-500/30">
              <Shield className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <h1 className="text-base font-bold tracking-tight text-white">
                  ShieldPrompt
                </h1>
                <span className="rounded-full bg-sky-500/15 px-2 py-0.5 text-xs font-medium text-sky-300 ring-1 ring-sky-500/25">
                  #BuildHybridAI
                </span>
              </div>
              <p className="hidden text-xs text-slate-400 sm:block">
                Hide private info on-device &rarr; Analyze safely with Hybrid AI
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Native Web Install / PWA Button (auto-hides if unsupported or installed) */}
            <InstallPwaButton />

            {/* Offline Simulator Pill */}
            <button
              type="button"
              onClick={() => setSimulateOffline((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition ring-1 ${
                isOnline
                  ? "bg-emerald-500/10 text-emerald-300 ring-emerald-500/30 hover:bg-emerald-500/20"
                  : "bg-amber-500/15 text-amber-300 ring-amber-500/40 hover:bg-amber-500/25"
              }`}
              title="Click to test how Hybrid AI keeps working when offline"
            >
              {isOnline ? (
                <>
                  <Wifi className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="sm:hidden">Online</span>
                  <span className="hidden sm:inline">Online (Test Offline)</span>
                </>
              ) : (
                <>
                  <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Offline</span>
                </>
              )}
            </button>

            {/* Firebase Setup Button */}
            <button
              type="button"
              onClick={() => setConfigModalOpen(true)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition ring-1 ${
                firebaseConnected
                  ? "bg-amber-500/15 text-amber-300 ring-amber-500/35 hover:bg-amber-500/25"
                  : "bg-slate-800/90 text-slate-200 ring-slate-700 hover:bg-slate-700"
              }`}
            >
              <Flame className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
              <span className="sm:hidden">{firebaseConnected ? "Live" : "Setup"}</span>
              <span className="hidden sm:inline">
                {firebaseConnected ? "Firebase Live" : "Firebase Setup"}
              </span>
            </button>

            {/* Pitch Slides Link */}
            <a
              href="/slides.html"
              target="_blank"
              rel="noreferrer"
              className="hidden items-center gap-1.5 rounded-full bg-slate-800/90 px-3 py-1.5 text-xs font-medium text-slate-200 ring-1 ring-slate-700 transition hover:bg-slate-700 sm:inline-flex"
            >
              <Presentation className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
              Pitch Slides
            </a>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-5 px-4 pt-5 pb-28 sm:space-y-6 sm:px-6 sm:py-6 lg:pb-8">
        {/* SLIM 3-STEP STATUS STRIP */}
        <section
          aria-label="Hybrid workflow overview"
          className="grid grid-cols-1 gap-3 sm:grid-cols-3"
        >
          <div className="flex items-center gap-3 rounded-xl border border-emerald-500/25 bg-emerald-500/5 px-4 py-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
              <Lock className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-emerald-300">
                1. On-Device Shield Active
              </div>
              <div className="truncate text-xs text-slate-300">
                {maskResult.secrets.length} private{" "}
                {maskResult.secrets.length === 1 ? "item" : "items"} hidden locally (
                {maskResult.bytesProtected} B)
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-sky-500/25 bg-sky-500/5 px-4 py-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-500/15 text-sky-400">
              {activeRoute.expectedTarget === "ON_DEVICE" ? (
                <Cpu className="h-4 w-4" />
              ) : (
                <Cloud className="h-4 w-4" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-1 text-xs font-semibold text-sky-300">
                <span>2. Mode: {activeRoute.firebaseMode}</span>
                <span className="font-normal text-slate-400">
                  Nano: {nanoAvailability}
                </span>
              </div>
              <div className="truncate text-xs text-slate-300">
                {nanoDownloadProgress !== null
                  ? `Downloading Gemini Nano: ${nanoDownloadProgress}%`
                  : activeRoute.expectedTarget === "ON_DEVICE"
                    ? "Target: Chrome Gemini Nano ($0.00)"
                    : "Target: Verified masked text -> Cloud Gemini"}
              </div>
              {(nanoAvailability === "downloadable" ||
                nanoAvailability === "downloading") && (
                <button
                  type="button"
                  disabled={nanoDownloadProgress !== null}
                  onClick={handleInitializeNano}
                  className="mt-1 rounded bg-sky-500/20 px-2 py-0.5 text-[11px] font-semibold text-sky-200 hover:bg-sky-500/30 disabled:opacity-50"
                >
                  {nanoDownloadProgress !== null
                    ? `Initializing (${nanoDownloadProgress}%)...`
                    : "Initialize Gemini Nano"}
                </button>
              )}
              {nanoInitError && (
                <div className="mt-1 text-[11px] text-amber-300">
                  {nanoInitError}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-500/15 text-violet-400">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-violet-300">
                3. Cloud Privacy Gate
              </div>
              <div className="truncate text-xs text-slate-300">
                {cloudPrivacyGate.passed
                  ? "Verified safe (0 raw PII)"
                  : "Cloud blocked (unmasked/image)"}{" "}
                ·{" "}
                {result
                  ? `${result.engineUsed} (${result.latencyMs}ms)`
                  : "Ready to scan"}
              </div>
            </div>
          </div>
        </section>

        {/* SAMPLE PRESETS & ROUTING CONTROL */}
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800/90 bg-slate-900/60 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-400">
              Try a sample:
            </span>
            {SAMPLE_DOCUMENTS.map((doc) => (
              <button
                key={doc.id}
                type="button"
                onClick={() => handleSelectPreset(doc.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  selectedPresetId === doc.id
                    ? "bg-sky-500 text-slate-950 font-semibold"
                    : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                }`}
              >
                {doc.title}
              </button>
            ))}
          </div>

          {/* Routing Mode Selector (supports all 4 Firebase InferenceModes) */}
          <div className="flex flex-wrap items-center gap-1 rounded-xl border border-slate-800 bg-slate-950 p-1">
            {(
              [
                { id: "auto", label: "Auto Hybrid" },
                { id: "force_on_device", label: "Only On-Device" },
                { id: "force_cloud", label: "Prefer Cloud" },
                { id: "only_in_cloud", label: "Only Cloud" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRoutingPreference(opt.id)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                  routingPreference === opt.id
                    ? "bg-slate-800 text-white shadow-sm"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </section>

        {/* MOBILE TAB SWITCHER (Hidden on desktop where both columns sit side by side) */}
        <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-slate-800 bg-slate-950 p-1 lg:hidden">
          <button
            type="button"
            onClick={() => setMobilePanel("input")}
            className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${
              mobilePanel === "input"
                ? "bg-sky-500 text-slate-950"
                : "text-slate-300 hover:text-white"
            }`}
          >
            1. Your Private Doc
          </button>
          <button
            type="button"
            onClick={() => setMobilePanel("masked")}
            className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${
              mobilePanel === "masked"
                ? "bg-emerald-500 text-slate-950"
                : "text-slate-300 hover:text-white"
            }`}
          >
            2. Safe Masked ({maskResult.secrets.length})
          </button>
        </div>

        {/* MAIN SPLIT WORKSPACE: YOUR PRIVATE DOC vs SAFE MASKED PREVIEW */}
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* LEFT: RAW PRIVATE DOCUMENT (STAYS ON DEVICE) */}
          <div
            className={`flex-col rounded-2xl border border-slate-800 bg-slate-900/70 ${
              mobilePanel === "input" ? "flex" : "hidden lg:flex"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-4 py-3.5 sm:px-5">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-sky-400" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-white">
                  Your Private Document
                </h2>
              </div>
              <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-xs text-slate-300">
                Stays 100% on your device
              </span>
            </div>

            <div className="p-4">
              <textarea
                value={rawText}
                onChange={(e) => {
                  setRawText(e.target.value);
                  setViewingHistoryRecord(false);
                }}
                maxLength={MAX_TEXT_INPUT_CHARS}
                rows={10}
                aria-label="Paste your private document here"
                placeholder="Paste a contract, medical report, email, or invoice..."
                className="w-full resize-none rounded-xl border border-slate-800 bg-slate-950/90 p-3.5 text-sm leading-relaxed text-slate-100 placeholder-slate-500 focus:border-sky-500/70 focus:outline-none"
              />

              {/* Multimodal Image Attachment (Strictly On-Device Only — Cloud Upload Disabled) */}
              <div className="mt-3 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
                  >
                    <ImagePlus className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                    Attach JPEG/PNG (On-Device Only)
                  </button>
                  {imageFile && (
                    <span className="inline-flex items-center gap-2 rounded-lg bg-amber-500/10 px-2.5 py-1 text-xs text-amber-200 ring-1 ring-amber-500/30">
                      {imageFile.name} (On-Device Only · Cloud Blocked)
                      <button
                        type="button"
                        aria-label="Remove attached image"
                        onClick={clearImage}
                        className="text-slate-400 hover:text-white"
                      >
                        &times;
                      </button>
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-400">
                  Cloud image uploads are disabled until verified visual redaction is built. Attached JPEG/PNG files run strictly on-device (Chrome Gemini Nano) and never leave your browser.
                </p>
                {imageValidationError && (
                  <p className="text-xs text-rose-300">{imageValidationError}</p>
                )}
              </div>
            </div>

            {/* DESKTOP ACTION BUTTONS (Mobile uses the sticky thumb bar below) */}
            <div className="mt-auto hidden flex-wrap items-center gap-3 border-t border-slate-800 px-5 py-4 lg:flex">
              <button
                type="button"
                disabled={isAnalyzing}
                onClick={() => runAnalysis("quick_summary")}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-2.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/20 disabled:opacity-50 sm:text-sm"
              >
                <Cpu className="h-4 w-4" aria-hidden="true" />
                {isAnalyzing && activeTask === "quick_summary"
                  ? "Scanning Locally..."
                  : "Quick Local Summary (Free)"}
              </button>

              <button
                type="button"
                disabled={isAnalyzing}
                onClick={() => runAnalysis("deep_audit")}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-sky-500 px-4 py-2.5 text-xs font-semibold text-slate-950 shadow-lg shadow-sky-500/20 transition hover:bg-sky-400 disabled:opacity-50 sm:text-sm"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                {isAnalyzing && activeTask !== "quick_summary"
                  ? "Running Hybrid Audit..."
                  : "Deep Safe Audit (Hybrid)"}
              </button>
            </div>
          </div>

          {/* RIGHT: SAFE MASKED VIEW (WHAT AI ACTUALLY SEES) */}
          <div
            className={`flex-col rounded-2xl border border-emerald-500/25 bg-slate-900/70 ${
              mobilePanel === "masked" ? "flex" : "hidden lg:flex"
            }`}
          >
            <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                <h2 className="text-sm font-semibold text-white">
                  Safe Masked Version (What Cloud AI Sees)
                </h2>
              </div>
              <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-300">
                {maskResult.secrets.length} Hidden
              </span>
            </div>

            <div className="flex-1 space-y-4 p-4">
              <div className="max-h-60 overflow-y-auto whitespace-pre-wrap rounded-xl border border-slate-800 bg-slate-950/90 p-3.5 font-mono text-xs leading-relaxed text-emerald-100/90">
                {maskResult.maskedText || "Waiting for text..."}
              </div>

              {/* Hidden Secrets Vault Pills */}
              <div>
                <div className="mb-2 text-xs font-medium text-slate-400">
                  Private Vault (Locked in Browser RAM — Never Uploaded):
                </div>
                {maskResult.secrets.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    No personal emails, IDs, bank numbers, or salaries detected yet.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {maskResult.secrets.map((secret) => (
                      <span
                        key={secret.token}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-950 px-2.5 py-1 text-xs"
                      >
                        <span className="font-mono font-semibold text-emerald-400">
                          {secret.token}
                        </span>
                        <span className="text-slate-500">&larr;</span>
                        <span className="text-slate-300">{secret.label}</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Uncertain Detections — Human Review Before Cloud Sync */}
              {maskResult.uncertainDetections.length > 0 && (
                <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-3">
                  <div className="mb-1.5 text-xs font-semibold text-amber-300">
                    Review Uncertain Items ({maskResult.uncertainDetections.length}) — Click to Mask Locally:
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {maskResult.uncertainDetections.map((item) => (
                      <button
                        key={item.value}
                        type="button"
                        title={item.reason}
                        onClick={() => handleApproveUncertain(item.value)}
                        className="inline-flex items-center gap-1 rounded-md border border-amber-500/35 bg-slate-950 px-2 py-1 text-xs text-amber-200 transition hover:bg-amber-500/20"
                      >
                        <span>+ Mask &ldquo;{item.value}&rdquo;</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="rounded-xl border border-slate-800 bg-slate-950/60 px-3.5 py-2.5 text-xs text-slate-300">
                <span className="font-semibold text-sky-300">Why this route: </span>
                {activeRoute.reason}
              </div>
            </div>
          </div>
        </section>

        {/* RESULTS CARD */}
        {result && (
          <section className="rounded-2xl border border-slate-800 bg-slate-900/85 p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      result.riskLevel === "HIGH"
                        ? "bg-rose-500/15 text-rose-300 ring-1 ring-rose-500/35"
                        : result.riskLevel === "MEDIUM"
                          ? "bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/35"
                          : "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/35"
                    }`}
                  >
                    {result.riskLevel === "HIGH" ? (
                      <AlertTriangle className="h-3.5 w-3.5" />
                    ) : (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    )}
                    {result.riskLevel} RISK ({result.riskScore}/100)
                  </span>

                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ${
                      result.engineUsed === "ON_DEVICE"
                        ? "bg-emerald-500/15 text-emerald-300 ring-emerald-500/35"
                        : result.engineUsed === "IN_CLOUD"
                          ? "bg-sky-500/15 text-sky-300 ring-sky-500/30"
                          : "bg-amber-500/15 text-amber-300 ring-amber-500/35"
                    }`}
                  >
                    {result.engineUsed === "ON_DEVICE" ? (
                      <Cpu className="h-3.5 w-3.5" />
                    ) : result.engineUsed === "IN_CLOUD" ? (
                      <Cloud className="h-3.5 w-3.5" />
                    ) : (
                      <AlertTriangle className="h-3.5 w-3.5" />
                    )}
                    {result.providerLabel}
                  </span>

                  <span className="text-xs text-slate-400">
                    {result.latencyMs}ms · Mode: {result.firebaseMode} · Source:{" "}
                    {result.actualInferenceSource ?? "none (fallback)"}
                    {streamChars > 0 && result.isLiveFirebase
                      ? ` · Streamed ${streamChars} chars`
                      : ""}
                  </span>
                </div>
                {viewingHistoryRecord && (
                  <p className="text-xs text-amber-300">
                    Viewing saved history record (masked tokens preserved to prevent cross-document vault leakage).
                  </p>
                )}

                <h3 className="text-lg font-bold text-white">
                  {formatOutput(result.headline)}
                </h3>
                <p className="max-w-3xl text-sm leading-relaxed text-slate-300">
                  {formatOutput(result.simpleSummary)}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowRestoredNames((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
              >
                {showRestoredNames ? (
                  <>
                    <Eye className="h-3.5 w-3.5 text-emerald-400" />
                    Showing Local Names
                  </>
                ) : (
                  <>
                    <EyeOff className="h-3.5 w-3.5 text-slate-400" />
                    Showing Masked Tokens
                  </>
                )}
              </button>
            </div>

            {/* Findings List */}
            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
              {result.findings.map((finding, idx) => (
                <div
                  key={`${finding.title}-${idx}`}
                  className="rounded-xl border border-slate-800 bg-slate-950/75 p-4"
                >
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <h4 className="text-sm font-semibold text-white">
                      {formatOutput(finding.title)}
                    </h4>
                    <span
                      className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                        finding.severity === "HIGH"
                          ? "bg-rose-500/15 text-rose-300"
                          : finding.severity === "MEDIUM"
                            ? "bg-amber-500/15 text-amber-300"
                            : "bg-emerald-500/15 text-emerald-300"
                      }`}
                    >
                      {finding.severity}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-300">
                    {formatOutput(finding.plainEnglish)}
                  </p>
                  <div className="mt-3 rounded-lg border border-sky-500/20 bg-sky-500/5 px-3 py-2 text-xs text-sky-200">
                    <span className="font-semibold text-sky-300">
                      Smart Fix:{" "}
                    </span>
                    {formatOutput(finding.suggestedFix)}
                  </div>
                </div>
              ))}
            </div>

            {/* Polite Safe Reply Draft */}
            <div className="mt-5 rounded-xl border border-slate-800 bg-slate-950/80 p-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-200">
                  Ready-to-Send Polite Reply (Restored Locally)
                </span>
                <button
                  type="button"
                  onClick={handleCopyReply}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
                >
                  {copiedReply ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy Reply
                    </>
                  )}
                </button>
              </div>
              <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-300">
                {safeReplyRestore.text}
              </pre>
              {safeReplyRestore.blockedTokens.length > 0 && (
                <div className="mt-2 rounded-lg border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                  Security Shield: Kept sensitive placeholders masked in outbound reply (
                  {safeReplyRestore.blockedTokens.join(", ")}) to prevent accidental secret leakage.
                </div>
              )}
            </div>

            {/* LIVE ZERO-LEAK PAYLOAD PROOF (Native <details> Disclosure) */}
            <details className="proof-disclosure group mt-4 rounded-xl border border-slate-800 bg-slate-950/70">
              <summary className="px-4 py-3 text-xs font-medium text-sky-300 select-none hover:text-sky-200">
                <ChevronRight className="h-3.5 w-3.5 shrink-0 transition-transform duration-200 group-open:rotate-90" />
                <Code2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                <span>
                  Inspect Exact Firebase Network Payload Proof (
                  {cloudPrivacyGate.passed
                    ? "Verified: 0 raw PII bytes, 0 unredacted images"
                    : "Cloud Upload Blocked by Privacy Gate"}
                  )
                </span>
              </summary>
              <div className="border-t border-slate-800 px-4 py-3">
                <pre className="max-h-52 overflow-auto font-mono text-xs leading-relaxed text-emerald-200/90">
                  {JSON.stringify(cloudPayloadProof, null, 2)}
                </pre>
              </div>
            </details>
          </section>
        )}

        {/* OFFLINE SAVED VAULT HISTORY */}
        <section
          aria-label="Offline saved audit history"
          className="rounded-2xl border border-slate-800/90 bg-slate-900/60 p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-sky-400" />
              <h2 className="text-sm font-semibold text-white">
                Offline Local Vault History
              </h2>
              <span className="rounded-full bg-slate-800 px-2 py-0.5 text-xs text-slate-300">
                {sessionStats.totalScans} saved on-device
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
              <span>
                On-Device:{" "}
                <strong className="text-emerald-300">
                  {sessionStats.onDeviceScans}
                </strong>
              </span>
              <span>
                Cloud:{" "}
                <strong className="text-sky-300">
                  {sessionStats.cloudScans}
                </strong>
              </span>
              <span>
                Demo Fallback:{" "}
                <strong className="text-amber-300">
                  {sessionStats.demoFallbackScans}
                </strong>
              </span>
              <span>
                Secrets Blocked:{" "}
                <strong className="text-white">
                  {sessionStats.totalSecretsHidden}
                </strong>
              </span>
              <span>
                Est. Cloud Saved:{" "}
                <strong className="text-emerald-300">
                  ${sessionStats.totalCloudCostSavedUsd.toFixed(3)}
                </strong>
              </span>
              {history.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    clearAuditHistory();
                    setHistory([]);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1 text-xs text-slate-300 transition hover:border-rose-500/40 hover:text-rose-300"
                >
                  <Trash2 className="h-3 w-3" />
                  Clear
                </button>
              )}
            </div>
          </div>

          {history.length === 0 ? (
            <p className="pt-3 text-xs text-slate-400">
              Run a scan above — your results are saved locally in this browser so you can review them anytime, even with Wi-Fi turned off.
            </p>
          ) : (
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {history.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-950/75 p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setViewingHistoryRecord(true);
                        setResult(item.result);
                      }}
                      className="text-left"
                    >
                      <div className="text-xs font-semibold text-white hover:text-sky-300">
                        {item.title}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-400">
                        {item.createdAt} · {item.secretsHidden} secrets hidden ·{" "}
                        {item.result.engineUsed === "ON_DEVICE"
                          ? "On-Device AI"
                          : item.result.engineUsed === "IN_CLOUD"
                            ? "Cloud AI"
                            : "Demo Fallback"}
                      </div>
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${item.title} history item`}
                      onClick={() =>
                        setHistory(deleteAuditHistoryRecord(item.id))
                      }
                      className="rounded p-1 text-slate-500 hover:bg-slate-800 hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="mt-2 truncate text-xs text-slate-300">
                    {item.result.headline}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      {/* STICKY MOBILE BOTTOM ACTION BAR (Thumb-Friendly + Safe-Area Padded) */}
      <div className="mobile-bottom-bar fixed right-0 bottom-0 left-0 z-30 border-t border-slate-800/90 bg-[#090d16]/95 pt-3 backdrop-blur-md lg:hidden">
        <div className="mx-auto flex max-w-2xl items-center gap-2.5">
          <button
            type="button"
            disabled={isAnalyzing}
            onClick={() => runAnalysis("quick_summary")}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3 py-2.5 text-xs font-semibold text-emerald-300 transition active:scale-[0.98] disabled:opacity-50"
          >
            <Cpu className="h-4 w-4 shrink-0" aria-hidden="true" />
            {isAnalyzing && activeTask === "quick_summary"
              ? "Scanning..."
              : "Quick Local"}
          </button>

          <button
            type="button"
            disabled={isAnalyzing}
            onClick={() => runAnalysis("deep_audit")}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-sky-500 px-3 py-2.5 text-xs font-semibold text-slate-950 shadow-lg shadow-sky-500/20 transition active:scale-[0.98] disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
            {isAnalyzing && activeTask !== "quick_summary"
              ? "Auditing..."
              : "Deep Safe Audit"}
          </button>
        </div>
      </div>

      <FirebaseConfigDialog
        open={configModalOpen}
        onClose={() => setConfigModalOpen(false)}
        onSaved={(connected) => setFirebaseConnected(connected)}
      />
    </div>
  );
}
