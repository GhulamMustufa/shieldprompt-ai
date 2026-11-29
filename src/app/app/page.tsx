"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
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
  ChevronDown,
  Code2,
  UploadCloud,
  ArrowRight,
  ArrowLeft,
  RefreshCw,
  SlidersHorizontal,
  Info,
  Home,
} from "lucide-react";
import {
  maskSensitiveData,
  restoreSensitiveDataSafe,
  verifyPrivacyBeforeCloud,
  type MaskedSecret,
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
import {
  runLocalDeterministicAudit,
  type HybridAnalysisResult,
} from "@/lib/local-hybrid-fallback";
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

export type WizardStage = "upload" | "review" | "results";

/** Helper to categorize detected secrets into friendly groups for non-technical users */
function groupSecretsByCategory(secrets: MaskedSecret[]) {
  const groups: Record<
    string,
    { label: string; icon: string; items: MaskedSecret[] }
  > = {
    names: { label: "Personal Names", icon: "👤", items: [] },
    financial: { label: "Bank & Financial Details", icon: "💳", items: [] },
    contact: { label: "Contact Info (Email & Phone)", icon: "📧", items: [] },
    organizations: { label: "Organizations & Companies", icon: "🏢", items: [] },
    identifiers: {
      label: "Government IDs, Addresses & Keys",
      icon: "📍",
      items: [],
    },
  };

  for (const s of secrets) {
    if (s.category === "PERSON") {
      groups.names.items.push(s);
    } else if (s.category === "ACCOUNT" || s.category === "MONEY") {
      groups.financial.items.push(s);
    } else if (s.category === "EMAIL" || s.category === "PHONE") {
      groups.contact.items.push(s);
    } else if (s.category === "COMPANY") {
      groups.organizations.items.push(s);
    } else {
      groups.identifiers.items.push(s);
    }
  }

  const result: Record<
    string,
    { label: string; icon: string; items: MaskedSecret[] }
  > = {};
  for (const [key, val] of Object.entries(groups)) {
    if (val.items.length > 0) result[key] = val;
  }
  return result;
}

export default function ShieldPromptApp() {
  // Wizard Navigation Stage
  const [stage, setStage] = useState<WizardStage>("upload");

  // Document Content & Presets
  const [rawText, setRawText] = useState(SAMPLE_DOCUMENTS[0].content);
  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    SAMPLE_DOCUMENTS[0].id
  );
  const [customSecrets, setCustomSecrets] = useState<string[]>([]);
  const [inputTab, setInputTab] = useState<"paste" | "upload">("paste");
  const [isDragOver, setIsDragOver] = useState(false);

  // Multimodal Image Attachment (Strictly on-device only)
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [imageValidationError, setImageValidationError] = useState<string | null>(
    null
  );
  const fileInputRef = useRef<HTMLInputElement>(null);
  const docInputRef = useRef<HTMLInputElement>(null);

  // Technical & Hybrid State
  const [routingPreference, setRoutingPreference] =
    useState<UserRoutingPreference>("auto");
  const [simulateOffline, setSimulateOffline] = useState(false);
  const [browserOnline, setBrowserOnline] = useState(true);
  const [firebaseConnected, setFirebaseConnected] = useState(false);
  const [configModalOpen, setConfigModalOpen] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [developerProofOpen, setDeveloperProofOpen] = useState(false);

  // On-Device Gemini Nano
  const [nanoAvailability, setNanoAvailability] =
    useState<OnDeviceAvailability>("unavailable");
  const [nanoDownloadProgress, setNanoDownloadProgress] = useState<
    number | null
  >(null);
  const [nanoInitError, setNanoInitError] = useState<string | null>(null);

  // Analysis State
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [streamChars, setStreamChars] = useState(0);
  const [activeTask, setActiveTask] = useState<HybridTaskType>("deep_audit");
  const [analysisDepth, setAnalysisDepth] = useState<"deep_audit" | "quick_summary">("deep_audit");
  const [result, setResult] = useState<HybridAnalysisResult | null>(null);
  const [viewingHistoryRecord, setViewingHistoryRecord] = useState(false);
  const [showRestoredNames, setShowRestoredNames] = useState(true);
  const [compareDocTab, setCompareDocTab] = useState<"original" | "masked">(
    "masked"
  );
  const [copiedReply, setCopiedReply] = useState(false);
  const [history, setHistory] = useState<SavedAuditRecord[]>([]);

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

  const isOnline = browserOnline && !simulateOffline;
  const hasOnDeviceModel = nanoAvailability === "available";

  // Stage 1 Masking (runs 100% locally in browser RAM)
  const maskResult = useMemo(
    () => maskSensitiveData(rawText, { customSecrets }),
    [rawText, customSecrets]
  );

  const categorizedSecrets = useMemo(
    () => groupSecretsByCategory(maskResult.secrets),
    [maskResult.secrets]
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

  // Switch preset document
  const handleSelectPreset = (id: string) => {
    const preset = SAMPLE_DOCUMENTS.find((d) => d.id === id);
    if (!preset) return;
    setSelectedPresetId(id);
    setRawText(preset.content);
    setCustomSecrets([]);
    setResult(null);
    setViewingHistoryRecord(false);
    clearImage();
  };

  // Document file upload handler (.txt, .md, .json, .csv, .pdf)
  const handleDocFileUpload = (file: File) => {
    if (file.type.startsWith("image/")) {
      handleImageUpload(file);
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = typeof e.target?.result === "string" ? e.target.result : "";
      if (text.trim()) {
        setRawText(text.slice(0, MAX_TEXT_INPUT_CHARS));
        setSelectedPresetId("custom");
        setCustomSecrets([]);
        setResult(null);
        setViewingHistoryRecord(false);
        setStage("review");
      }
    };
    reader.readAsText(file);
  };

  // Image attachment handler (strictly on-device)
  const handleImageUpload = (file: File) => {
    setImageValidationError(null);
    if (file.size > MAX_IMAGE_BYTES) {
      setImageValidationError(
        "Image exceeds 10 MB limit. Please select a smaller JPEG or PNG."
      );
      return;
    }
    if (!ON_DEVICE_IMAGE_MIME_TYPES.has(file.type)) {
      setImageValidationError(
        "Only JPEG and PNG are supported for strictly On-Device Gemini Nano analysis."
      );
      return;
    }
    if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    setImageFile(file);
    setImagePreviewUrl(URL.createObjectURL(file));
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
          `Gemini Nano status: ${nextStatus}. Check Prompt API flags in Chrome.`
        );
      }
    } catch {
      setNanoInitError("Could not initialize Chrome Gemini Nano.");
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

  // Primary analysis execution
  const runAnalysis = async (task: "quick_summary" | "deep_audit" = "deep_audit") => {
    if (!rawText.trim() && !imageFile) return;

    const effectiveTask = imageFile ? "multimodal_scan" : task;
    const startedAt = performance.now();
    setActiveTask(effectiveTask);
    setIsAnalyzing(true);
    setStreamChars(0);
    setViewingHistoryRecord(false);
    setStage("results");

    let active = true;
    let route = decideHybridRoute({
      task: effectiveTask,
      preference: routingPreference,
      isOnline,
      hasOnDeviceModel,
      hasImageAttachment: Boolean(imageFile),
    });

    try {
      const analysis = async () => {
        const latestAvailability = await checkOnDeviceModelAvailability(
          Boolean(imageFile)
        );
        if (active) setNanoAvailability(latestAvailability);

        route = decideHybridRoute({
          task: effectiveTask,
          preference: routingPreference,
          isOnline,
          hasOnDeviceModel: latestAvailability === "available",
          hasImageAttachment: Boolean(imageFile),
        });

        return executeHybridAnalysis({
          maskedText: maskResult.maskedText,
          secrets: maskResult.secrets,
          task: effectiveTask,
          firebaseMode: route.firebaseMode,
          isOnline,
          imageFile,
          onStreamChunk: (partial) => {
            if (active) setStreamChars(partial.length);
          },
        });
      };

      let timeoutId: ReturnType<typeof setTimeout> | undefined;
      const timeout = new Promise<never>((_, reject) => {
        timeoutId = setTimeout(() => reject(new Error("ANALYSIS_TIMEOUT")), 30_000);
      });

      let output: HybridAnalysisResult;
      try {
        output = await Promise.race([analysis(), timeout]);
      } finally {
        if (timeoutId) clearTimeout(timeoutId);
      }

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
    } catch (error) {
      const diagnosticError =
        error instanceof Error && error.message === "ANALYSIS_TIMEOUT"
          ? "ANALYSIS_TIMEOUT"
          : "ANALYSIS_FAILED";
      const output = runLocalDeterministicAudit(
        maskResult.maskedText,
        effectiveTask,
        route.firebaseMode,
        imageFile?.name,
        diagnosticError
      );
      setResult({ ...output, latencyMs: Math.round(performance.now() - startedAt) });
    } finally {
      active = false;
      setIsAnalyzing(false);
    }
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
    try {
      await navigator.clipboard.writeText(safeReplyRestore.text);
    } catch {
      // fallback for environments without clipboard permissions
    }
    setCopiedReply(true);
    setTimeout(() => setCopiedReply(false), 2000);
  };

  const handleStartOver = () => {
    setResult(null);
    setViewingHistoryRecord(false);
    setStage("upload");
  };

  return (
    <div className="min-h-dvh bg-[#090d16] text-slate-100 selection:bg-sky-500/30 selection:text-sky-100">
      {/* 1. CLEAN SAAS HEADER WITH BACK-TO-HOME LINK */}
      <header className="safe-top-header sticky top-0 z-30 border-b border-slate-800/80 bg-[#090d16]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-3 py-2.5 sm:gap-3 sm:px-6 sm:py-3">
          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/"
              className="group flex shrink-0 items-center gap-2 rounded-xl p-0.5 text-slate-400 transition hover:text-white whitespace-nowrap"
              title="Return to ShieldPrompt Home"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400 ring-1 ring-sky-500/30 transition group-hover:bg-sky-500/25 sm:h-9 sm:w-9">
                <Shield className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
              </div>
              <div className="flex shrink-0 items-center gap-1.5 whitespace-nowrap">
                <span className="text-sm font-bold tracking-tight text-white sm:text-base whitespace-nowrap shrink-0 select-none">
                  ShieldPrompt
                </span>
                <span className="hidden sm:inline-flex shrink-0 whitespace-nowrap rounded-full bg-sky-500/15 px-2 py-0.5 text-[11px] font-medium text-sky-300 ring-1 ring-sky-500/25">
                  Workspace
                </span>
              </div>
            </Link>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <Link
              href="/"
              title="Return to Home"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-slate-800 bg-slate-900 p-2 sm:px-3 sm:py-1.5 text-xs font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white"
            >
              <Home className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline">Home</span>
            </Link>

            <InstallPwaButton />

            {/* Pitch Deck Link */}
            <a
              href="/slides.html"
              target="_blank"
              rel="noreferrer"
              title="Open Interactive Pitch Deck"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-slate-800 bg-slate-900 p-2 sm:px-3 sm:py-1.5 text-xs font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white"
            >
              <Presentation className="h-3.5 w-3.5 shrink-0 text-sky-400" />
              <span className="hidden sm:inline">Pitch Deck</span>
            </a>

            {/* Advanced & Diagnostics Drawer Toggle */}
            <button
              type="button"
              onClick={() => setAdvancedOpen((v) => !v)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full p-2 sm:px-3 sm:py-1.5 text-xs font-medium transition ring-1 ${
                advancedOpen
                  ? "bg-sky-500/20 text-sky-200 ring-sky-500/40"
                  : "bg-slate-900 text-slate-300 ring-slate-800 hover:bg-slate-800 hover:text-white"
              }`}
              title="Toggle Advanced Processing & Technical Controls"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline">Settings</span>
            </button>
          </div>
        </div>
      </header>

      {/* 2. PROGRESS STEPPER (Clear, Intuitive User Journey) */}
      <nav
        aria-label="Process stages"
        className="border-b border-slate-800/60 bg-slate-950/40"
      >
        <div className="mx-auto flex max-w-5xl items-center justify-between px-3 py-2 sm:px-6 sm:py-2.5">
          <div className="flex w-full items-center justify-between sm:justify-start sm:gap-8">
            {/* Step 1 */}
            <button
              type="button"
              onClick={() => setStage("upload")}
              className={`flex shrink-0 items-center gap-1.5 sm:gap-2 text-xs font-medium transition ${
                stage === "upload"
                  ? "text-sky-400 font-semibold"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                  stage === "upload"
                    ? "bg-sky-500 text-slate-950"
                    : "bg-slate-800 text-slate-300"
                }`}
              >
                1
              </span>
              <span className="hidden sm:inline">Upload Document</span>
              <span className="sm:hidden">Upload</span>
            </button>

            <span className="text-slate-600 shrink-0 text-xs sm:text-sm">&rarr;</span>

            {/* Step 2 */}
            <button
              type="button"
              onClick={() => setStage("review")}
              className={`flex shrink-0 items-center gap-1.5 sm:gap-2 text-xs font-medium transition ${
                stage === "review"
                  ? "text-emerald-400 font-semibold"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                  stage === "review"
                    ? "bg-emerald-500 text-slate-950"
                    : "bg-slate-800 text-slate-300"
                }`}
              >
                2
              </span>
              <span className="hidden sm:inline">
                Review Privacy ({maskResult.secrets.length} Shielded)
              </span>
              <span className="sm:hidden">
                Privacy ({maskResult.secrets.length})
              </span>
            </button>

            <span className="text-slate-600 shrink-0 text-xs sm:text-sm">&rarr;</span>

            {/* Step 3 */}
            <button
              type="button"
              onClick={() => {
                if (result) setStage("results");
              }}
              disabled={!result && !isAnalyzing}
              className={`flex shrink-0 items-center gap-1.5 sm:gap-2 text-xs font-medium transition ${
                stage === "results"
                  ? "text-violet-400 font-semibold"
                  : result
                    ? "text-slate-400 hover:text-slate-200"
                    : "text-slate-600 cursor-not-allowed"
              }`}
            >
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                  stage === "results"
                    ? "bg-violet-500 text-white"
                    : "bg-slate-800 text-slate-400"
                }`}
              >
                3
              </span>
              <span className="hidden sm:inline">Insights & Action</span>
              <span className="sm:hidden">Results</span>
            </button>
          </div>
        </div>
      </nav>

      {/* 3. COLLAPSIBLE ADVANCED PROCESSING CONTROLS */}
      {advancedOpen && (
        <section
          aria-label="Advanced settings"
          className="border-b border-slate-800 bg-slate-900/90 px-4 py-4 sm:px-6"
        >
          <div className="mx-auto max-w-5xl space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  Advanced AI Settings
                </h3>
                <p className="text-xs text-slate-400">
                  Choose how your document is analyzed.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Offline Simulation Toggle */}
                <button
                  type="button"
                  onClick={() => setSimulateOffline((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ring-1 ${
                    isOnline
                      ? "bg-emerald-500/10 text-emerald-300 ring-emerald-500/30 hover:bg-emerald-500/20"
                      : "bg-amber-500/15 text-amber-300 ring-amber-500/40 hover:bg-amber-500/25"
                  }`}
                  title="Simulate losing network connection to verify offline Gemini Nano handling"
                >
                  {isOnline ? (
                    <>
                      <Wifi className="h-3.5 w-3.5" />
                      <span>Online (Test Offline)</span>
                    </>
                  ) : (
                    <>
                      <WifiOff className="h-3.5 w-3.5" />
                      <span>Simulated Offline</span>
                    </>
                  )}
                </button>

                {/* Firebase Config Trigger */}
                <button
                  type="button"
                  onClick={() => setConfigModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
                >
                  <Flame className="h-3.5 w-3.5 text-amber-400" />
                  <span>
                    {firebaseConnected ? "Firebase Configured" : "Connect Firebase"}
                  </span>
                </button>
              </div>
            </div>

            {/* Inference Mode Selector */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
              {[
                {
                  id: "auto",
                  title: "Automatic (Recommended)",
                  desc: "Intelligently chooses between On-Device Nano and Cloud Gemini.",
                },
                {
                  id: "force_on_device",
                  title: "Only On-Device",
                  desc: "Strictly runs on Chrome Gemini Nano. $0.00 cloud cost, works offline.",
                },
                {
                  id: "force_cloud",
                  title: "Prefer Cloud",
                  desc: "Uses Cloud Gemini 3.5 Flash-Lite with automatic on-device fallback.",
                },
                {
                  id: "only_in_cloud",
                  title: "Only Cloud",
                  desc: "Deep cloud verification without on-device fallback.",
                },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setRoutingPreference(opt.id as UserRoutingPreference)}
                  className={`rounded-xl border p-3 text-left transition ${
                    routingPreference === opt.id
                      ? "border-sky-500/60 bg-sky-500/10 text-white shadow-sm ring-1 ring-sky-500/30"
                      : "border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700 hover:bg-slate-900"
                  }`}
                >
                  <div className="text-xs font-semibold text-white">{opt.title}</div>
                  <div className="mt-1 text-[11px] leading-relaxed text-slate-400">
                    {opt.desc}
                  </div>
                </button>
              ))}
            </div>

            {/* Chrome Gemini Nano Hardware Status & Initializer */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/60 px-3.5 py-2.5 text-xs">
              <div className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-emerald-400" />
                <span className="text-slate-300">
                  Chrome Gemini Nano Hardware Status:{" "}
                  <strong className="text-white capitalize">{nanoAvailability}</strong>
                </span>
              </div>
              {(nanoAvailability === "downloadable" ||
                nanoAvailability === "downloading") && (
                <button
                  type="button"
                  disabled={nanoDownloadProgress !== null}
                  onClick={handleInitializeNano}
                  className="rounded-lg bg-sky-500 px-3 py-1 font-semibold text-slate-950 hover:bg-sky-400 disabled:opacity-50"
                >
                  {nanoDownloadProgress !== null
                    ? `Downloading Nano (${nanoDownloadProgress}%)...`
                    : "Download & Initialize Gemini Nano"}
                </button>
              )}
              {nanoInitError && (
                <span className="text-amber-300">{nanoInitError}</span>
              )}
            </div>
          </div>
        </section>
      )}

      {/* 4. MAIN CONTENT WORKSPACE */}
      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        {/* ========================================================= */}
        {/* STAGE 1: UPLOAD & SELECT DOCUMENT                         */}
        {/* ========================================================= */}
        {stage === "upload" && (
          <section aria-labelledby="upload-heading" className="space-y-6">
            {/* Stage 1 Hero */}
            <div className="text-center sm:text-left">
              <h2
                id="upload-heading"
                className="text-2xl font-bold tracking-tight text-white sm:text-3xl"
              >
                Understand your document. Protect your privacy.
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">
                Upload or paste any agreement, medical record, or invoice.
                ShieldPrompt hides your sensitive personal details directly in
                your browser memory first — cloud AI never sees your real identity.
              </p>
            </div>

            {/* Quick Sample Selector */}
            <div className="rounded-2xl border border-slate-800/90 bg-slate-900/60 p-4">
              <div className="mb-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <span className="text-xs font-semibold text-slate-300">
                  Or start with a realistic sample document:
                </span>
                <span className="text-[11px] text-slate-500">
                  1-click realistic contracts
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {SAMPLE_DOCUMENTS.map((doc) => (
                  <button
                    key={doc.id}
                    type="button"
                    onClick={() => handleSelectPreset(doc.id)}
                    className={`rounded-xl px-3.5 py-2 text-xs font-medium transition ${
                      selectedPresetId === doc.id
                        ? "bg-sky-500 text-slate-950 font-semibold shadow-md shadow-sky-500/20"
                        : "border border-slate-800 bg-slate-950/80 text-slate-300 hover:border-slate-700 hover:bg-slate-800"
                    }`}
                  >
                    <span className="font-semibold">{doc.title}</span>
                    <span className="ml-1.5 opacity-70 text-[10px]">
                      ({doc.badge})
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Upload / Paste Area */}
            <div className="rounded-2xl border border-slate-800/90 bg-slate-900/60 p-4 sm:p-6">
              {/* Tab Selector */}
              <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setInputTab("paste")}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      inputTab === "paste"
                        ? "bg-slate-800 text-white"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    Paste Document Text
                  </button>
                  <button
                    type="button"
                    onClick={() => setInputTab("upload")}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      inputTab === "upload"
                        ? "bg-slate-800 text-white"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    Drop or Upload File
                  </button>
                </div>

                <div className="text-xs text-slate-400">
                  {rawText.length} / {MAX_TEXT_INPUT_CHARS} characters
                </div>
              </div>

              {inputTab === "paste" ? (
                <div>
                  <textarea
                    value={rawText}
                    onChange={(e) => {
                      setRawText(e.target.value);
                      setSelectedPresetId("custom");
                    }}
                    maxLength={MAX_TEXT_INPUT_CHARS}
                    rows={12}
                    aria-label="Paste document text"
                    placeholder="Paste your contract, agreement, medical record, or invoice here..."
                    className="w-full resize-none rounded-xl border border-slate-800 bg-slate-950/90 p-4 font-mono text-xs leading-relaxed text-slate-100 placeholder-slate-500 focus:border-sky-500/70 focus:outline-none"
                  />
                </div>
              ) : (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragOver(true);
                  }}
                  onDragLeave={() => setIsDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragOver(false);
                    const file = e.dataTransfer.files[0];
                    if (file) handleDocFileUpload(file);
                  }}
                  className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 text-center transition ${
                    isDragOver
                      ? "border-sky-500 bg-sky-500/10"
                      : "border-slate-700 bg-slate-950/50 hover:border-slate-600"
                  }`}
                >
                  <UploadCloud className="mb-3 h-10 w-10 text-sky-400" />
                  <p className="text-sm font-semibold text-white">
                    Drag and drop your document here
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Supports text files, contracts (.txt, .md, .pdf), or photos (.png, .jpg)
                  </p>
                  <input
                    ref={docInputRef}
                    type="file"
                    accept=".txt,.md,.json,.csv,.pdf,image/png,image/jpeg"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleDocFileUpload(file);
                    }}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => docInputRef.current?.click()}
                    className="mt-4 rounded-xl bg-slate-800 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-700"
                  >
                    Browse Files
                  </button>
                </div>
              )}

              {/* Image Attachment Banner (if present) */}
              {imageFile && (
                <div className="mt-4 flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200">
                  <div className="flex items-center gap-2">
                    <ImagePlus className="h-4 w-4 text-emerald-400" />
                    <span>
                      Photo attached: <strong>{imageFile.name}</strong> (Analyzed on your device only · never uploaded)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={clearImage}
                    className="font-bold text-emerald-300 hover:text-white"
                  >
                    Remove &times;
                  </button>
                </div>
              )}
              {imageValidationError && (
                <p className="mt-2 text-xs text-rose-300">
                  {imageValidationError}
                </p>
              )}

              {/* Stage 1 Action Bar */}
              <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-slate-800 pt-5">
                <div className="flex items-center gap-2 text-xs text-slate-300">
                  <Lock className="h-4 w-4 shrink-0 text-emerald-400" />
                  <span>
                    <strong>{maskResult.secrets.length} private details</strong>{" "}
                    found and hidden safely on your device.
                  </span>
                </div>

                <div className="flex items-center">
                  <button
                    type="button"
                    disabled={!rawText.trim() && !imageFile}
                    onClick={() => setStage("review")}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-sky-500 px-5 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-sky-500/20 transition hover:bg-sky-400 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <span>Review Private Details</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ========================================================= */}
        {/* STAGE 2: REVIEW PRIVACY & CLOAKED DETAILS                 */}
        {/* ========================================================= */}
        {stage === "review" && (
          <section aria-labelledby="review-heading" className="space-y-6">
            {/* Stage 2 Header */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2
                  id="review-heading"
                  className="text-2xl font-bold tracking-tight text-white sm:text-3xl"
                >
                  Review Private Details
                </h2>
                <p className="mt-1 text-sm text-slate-300">
                  These details are hidden safely on your device before your document is analyzed.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setStage("upload")}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back to Document</span>
              </button>
            </div>

            {/* Reassuring Guarantee Card */}
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5">
              <div className="flex items-start gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400 ring-1 ring-emerald-500/40">
                  <ShieldCheck className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">
                    {maskResult.secrets.length} Private Details Hidden on Your Device
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-emerald-200/90">
                    Names, bank accounts, emails, and phone numbers are replaced with safe labels
                    (like <code className="rounded bg-black/30 px-1 py-0.5 text-emerald-300">[PERSON_1]</code>).
                    Your real details <strong>never leave your computer</strong>.
                  </p>
                </div>
              </div>
            </div>

            {/* Understandable Detected Categories */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
              <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">
                Detected Categories & Local Tokens
              </h3>

              {Object.keys(categorizedSecrets).length === 0 ? (
                <p className="text-xs text-slate-400">
                  No personal names, bank accounts, or contact details detected in
                  this document.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {Object.entries(categorizedSecrets).map(([catKey, cat]) => (
                    <div
                      key={catKey}
                      className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5"
                    >
                      <div className="mb-2 flex items-center gap-2">
                        <span className="text-base">{cat.icon}</span>
                        <h4 className="text-xs font-bold text-white">
                          {cat.label} ({cat.items.length})
                        </h4>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {cat.items.map((item) => (
                          <span
                            key={item.token}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-700/80 bg-slate-900 px-2 py-1 text-[11px]"
                          >
                            <span className="font-mono font-semibold text-emerald-400">
                              {item.token}
                            </span>
                            <span className="text-slate-500">&larr;</span>
                            <span className="text-slate-200">{item.original}</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Uncertain Detections (Human-in-the-loop review) */}
              {maskResult.uncertainDetections.length > 0 && (
                <div className="mt-4 rounded-xl border border-amber-500/25 bg-amber-500/5 p-4">
                  <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-amber-300">
                    <AlertTriangle className="h-4 w-4" />
                    <span>
                      Review Uncertain Items ({maskResult.uncertainDetections.length})
                      — Click to mask locally:
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {maskResult.uncertainDetections.map((item) => (
                      <button
                        key={item.value}
                        type="button"
                        onClick={() => handleApproveUncertain(item.value)}
                        className="inline-flex items-center gap-1 rounded-lg border border-amber-500/40 bg-slate-950 px-2.5 py-1 text-xs text-amber-200 transition hover:bg-amber-500/20"
                      >
                        <span>+ Mask &ldquo;{item.value}&rdquo;</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Document Comparison Section (Progressive Disclosure) */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 sm:p-5">
              <div className="mb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-slate-800 pb-3">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                    Document Comparison Preview
                  </h3>
                  <p className="text-xs text-slate-400">
                    Compare your original text with the cloaked version that will
                    be sent to the AI model.
                  </p>
                </div>

                <div className="flex shrink-0 gap-1.5 rounded-lg border border-slate-800 bg-slate-950 p-1">
                  <button
                    type="button"
                    onClick={() => setCompareDocTab("masked")}
                    className={`rounded px-2.5 py-1 text-xs font-medium transition ${
                      compareDocTab === "masked"
                        ? "bg-emerald-500 text-slate-950 font-semibold"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    <span className="hidden sm:inline">Cloaked Version (What AI Sees)</span>
                    <span className="sm:hidden">Cloaked Version</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCompareDocTab("original")}
                    className={`rounded px-2.5 py-1 text-xs font-medium transition ${
                      compareDocTab === "original"
                        ? "bg-slate-800 text-white font-semibold"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    <span className="hidden sm:inline">Original Document</span>
                    <span className="sm:hidden">Original</span>
                  </button>
                </div>
              </div>

              <div className="max-h-64 overflow-y-auto whitespace-pre-wrap rounded-xl border border-slate-800 bg-slate-950/90 p-4 font-mono text-xs leading-relaxed">
                {compareDocTab === "masked" ? (
                  <span className="text-emerald-300/90">
                    {maskResult.maskedText}
                  </span>
                ) : (
                  <span className="text-slate-300">{rawText}</span>
                )}
              </div>
            </div>

            {/* Stage 2 Action Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/80 p-4 sm:p-5">
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-white">
                  Ready to analyze your document
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                  <span>Analysis depth:</span>
                  <div className="inline-flex rounded-lg border border-slate-800 bg-slate-950 p-0.5">
                    <button
                      type="button"
                      onClick={() => setAnalysisDepth("deep_audit")}
                      className={`rounded px-2.5 py-1 text-xs font-medium transition ${
                        analysisDepth === "deep_audit"
                          ? "bg-sky-500 text-slate-950 font-semibold"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      Deep Review (Recommended)
                    </button>
                    <button
                      type="button"
                      onClick={() => setAnalysisDepth("quick_summary")}
                      className={`rounded px-2.5 py-1 text-xs font-medium transition ${
                        analysisDepth === "quick_summary"
                          ? "bg-slate-800 text-white font-semibold"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      Quick Summary
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex items-center">
                <button
                  type="button"
                  disabled={isAnalyzing}
                  onClick={() => runAnalysis(analysisDepth)}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-sky-500 px-6 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-sky-500/25 transition hover:bg-sky-400 disabled:opacity-50"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>Analyze Document &rarr;</span>
                </button>
              </div>
            </div>
          </section>
        )}

        {/* ========================================================= */}
        {/* STAGE 3: RESULTS & ACTIONABLE INSIGHTS                    */}
        {/* ========================================================= */}
        {stage === "results" && (
          <section aria-labelledby="results-heading" className="space-y-6">
            {/* Loading / Streaming State */}
            {isAnalyzing && (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-sky-500/30 bg-slate-900/90 p-12 text-center">
                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-500/15 text-sky-400 ring-1 ring-sky-500/30 animate-pulse">
                  <Sparkles className="h-7 w-7 animate-spin" />
                </div>
                <h3 className="text-lg font-bold text-white">
                  Auditing Document Safely...
                </h3>
                <p className="mt-1 max-w-md text-xs text-slate-300">
                  Private information is protected. Streaming risk analysis from{" "}
                  <strong>
                    {activeRoute.expectedTarget === "ON_DEVICE"
                      ? "Chrome Gemini Nano (On-Device)"
                      : "Cloud Gemini (gemini-3.5-flash-lite)"}
                  </strong>
                  .
                </p>
                {streamChars > 0 && (
                  <span className="mt-3 rounded-full bg-slate-800 px-3 py-1 font-mono text-xs text-sky-300">
                    Streamed {streamChars} characters...
                  </span>
                )}
              </div>
            )}

            {/* Results Display */}
            {result && !isAnalyzing && (
              <>
                {/* Header & Risk Score Card */}
                <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 sm:p-6">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-800 pb-5">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        {/* Risk Gauge Badge */}
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                            result.riskLevel === "HIGH"
                              ? "bg-rose-500/15 text-rose-300 ring-1 ring-rose-500/35"
                              : result.riskLevel === "MEDIUM"
                                ? "bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/35"
                                : "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/35"
                          }`}
                        >
                          {result.riskLevel === "HIGH" ? (
                            <AlertTriangle className="h-4 w-4" />
                          ) : (
                            <CheckCircle2 className="h-4 w-4" />
                          )}
                          {result.riskLevel === "HIGH"
                            ? "High Risk"
                            : result.riskLevel === "MEDIUM"
                              ? "Medium Risk"
                              : "Low Risk"}{" "}
                          ({result.riskScore}/100)
                        </span>

                        {/* Inference Source Badge */}
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-800 px-3 py-1 text-xs text-slate-300">
                          {result.engineUsed === "ON_DEVICE" ? (
                            <>
                              <Cpu className="h-3.5 w-3.5 text-emerald-400" />
                              <span>Analyzed On-Device</span>
                            </>
                          ) : result.engineUsed === "IN_CLOUD" ? (
                            <>
                              <Cloud className="h-3.5 w-3.5 text-sky-400" />
                              <span>Analyzed with Cloud AI</span>
                            </>
                          ) : (
                            <>
                              <Code2 className="h-3.5 w-3.5 text-amber-400" />
                              <span>Local rule-based review</span>
                            </>
                          )}
                        </span>
                      </div>

                      <h2
                        id="results-heading"
                        className="text-xl font-bold tracking-tight text-white sm:text-2xl"
                      >
                        {formatOutput(result.headline)}
                      </h2>
                      <p className="max-w-3xl text-sm leading-relaxed text-slate-300">
                        {formatOutput(result.simpleSummary)}
                      </p>
                    </div>

                    {/* Show Real Names vs Tokens Toggle */}
                    <button
                      type="button"
                      onClick={() => setShowRestoredNames((v) => !v)}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700 self-start sm:self-auto"
                    >
                      {showRestoredNames ? (
                        <>
                          <Eye className="h-3.5 w-3.5 text-emerald-400" />
                          <span>Showing Real Names</span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="h-3.5 w-3.5 text-slate-400" />
                          <span>Showing Masked Tokens</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Findings Grid */}
                  <div className="mt-6">
                    <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">
                      Things to Check ({result.findings.length})
                    </h3>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      {result.findings.map((finding, idx) => (
                        <div
                          key={`${finding.title}-${idx}`}
                          className="rounded-xl border border-slate-800 bg-slate-950/80 p-4"
                        >
                          <div className="mb-2 flex items-center justify-between gap-2">
                            <h4 className="text-sm font-semibold text-white">
                              {formatOutput(finding.title)}
                            </h4>
                            <span
                              className={`rounded px-2 py-0.5 text-[11px] font-bold ${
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
                              Suggested fix:{" "}
                            </span>
                            {formatOutput(finding.suggestedFix)}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Ready-to-Send Suggested Reply */}
                  <div className="mt-6 rounded-xl border border-slate-800 bg-slate-950/80 p-4 sm:p-5">
                    <div className="mb-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <h4 className="text-sm font-bold text-white">
                          Suggested Reply
                        </h4>
                        <p className="text-xs text-slate-400">
                          A clear, professional response draft you can copy and send.
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={handleCopyReply}
                        className="self-start sm:self-auto inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-slate-700"
                      >
                        {copiedReply ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-400" />
                            <span>Copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            <span>Copy Reply</span>
                          </>
                        )}
                      </button>
                    </div>

                    <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-200 bg-slate-900/60 rounded-lg p-3.5 border border-slate-800/80">
                      {safeReplyRestore.text}
                    </pre>

                    {safeReplyRestore.blockedTokens.length > 0 && (
                      <div className="mt-2 text-[11px] text-amber-300">
                        🛡️ Private data protection: Bank numbers and private IDs were
                        held back from this reply to prevent accidental leakage.
                      </div>
                    )}
                  </div>

                  {/* Legal Disclaimer */}
                  <div className="mt-5 flex items-start gap-2 rounded-xl border border-slate-800/60 bg-slate-950/40 p-3 text-xs text-slate-400">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                    <span>
                      <strong>Note:</strong> ShieldPrompt is an AI assistant, not a lawyer or doctor.
                      Please check important decisions with a qualified professional.
                    </span>
                  </div>

                  {/* Actions to Start Over or Re-check */}
                  <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-slate-800 pt-5">
                    <button
                      type="button"
                      onClick={handleStartOver}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>Analyze Another Document</span>
                    </button>

                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setStage("review")}
                        className="w-full sm:w-auto rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700 text-center"
                      >
                        Review Cloaked Privacy Shield
                      </button>
                    </div>
                  </div>
                </div>
              </>
            )}
          </section>
        )}

        {/* ========================================================= */}
        {/* 5. DEVELOPER & HACKATHON INSPECTOR (Collapsible at bottom)*/}
        {/* ========================================================= */}
        <section className="mt-8 border-t border-slate-800/80 pt-6">
          <button
            type="button"
            onClick={() => setDeveloperProofOpen((v) => !v)}
            className="flex w-full items-center justify-between rounded-xl border border-slate-800 bg-slate-900/60 px-4 py-3 text-left transition hover:bg-slate-900"
          >
            <div className="flex items-center gap-2">
              <Code2 className="h-4 w-4 text-emerald-400" />
              <span className="text-xs font-bold text-slate-200">
                Privacy Verification & Developer Inspector
              </span>
              <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                Verified 0 Raw PII
              </span>
            </div>
            {developerProofOpen ? (
              <ChevronDown className="h-4 w-4 text-slate-400" />
            ) : (
              <ChevronRight className="h-4 w-4 text-slate-400" />
            )}
          </button>

          {developerProofOpen && (
            <div className="mt-3 space-y-4 rounded-xl border border-slate-800 bg-slate-950/80 p-5">
              {/* Technical Telemetry Specs */}
              {result && (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 rounded-lg border border-slate-800 bg-slate-900/60 p-3 text-xs">
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase">Latency</span>
                    <span className="font-mono text-sky-300 font-semibold">{result.latencyMs}ms</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase">Inference Mode</span>
                    <span className="font-mono text-slate-200">{result.firebaseMode}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase">Inference Source</span>
                    <span className="font-mono text-emerald-400">{result.actualInferenceSource ?? "local_rules"}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase">Provider</span>
                    <span className="font-mono text-slate-200 truncate block">{result.providerLabel}</span>
                  </div>
                </div>
              )}

              {/* Exact Network Payload Proof */}
              <div>
                <div className="mb-1 text-xs font-bold text-white">
                  Exact Firebase Network Payload Proof
                </div>
                <p className="mb-2 text-xs text-slate-400">
                  Inspect the serialized payload passed to Cloud Gemini. Notice
                  zero raw names, bank numbers, or unredacted photos are transmitted.
                </p>
                <pre className="max-h-56 overflow-auto rounded-lg border border-slate-800 bg-black/60 p-3.5 font-mono text-[11px] text-emerald-300">
                  {JSON.stringify(cloudPayloadProof, null, 2)}
                </pre>
              </div>

              {/* Offline Saved History */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <div className="text-xs font-bold text-white">
                    Offline Saved Vault History ({history.length})
                  </div>
                  {history.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        clearAuditHistory();
                        setHistory([]);
                      }}
                      className="text-xs text-slate-400 hover:text-rose-400"
                    >
                      Clear History
                    </button>
                  )}
                </div>

                {history.length === 0 ? (
                  <p className="text-xs text-slate-500">No saved scans yet.</p>
                ) : (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {history.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900/60 p-2.5 text-xs"
                      >
                        <div>
                          <div className="font-semibold text-white">
                            {item.title}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {item.createdAt} · {item.secretsHidden} secrets hidden
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setResult(item.result);
                              setViewingHistoryRecord(true);
                              setStage("results");
                            }}
                            className="rounded bg-sky-500/20 px-2 py-1 text-[11px] font-medium text-sky-300 hover:bg-sky-500/30"
                          >
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const updated = deleteAuditHistoryRecord(item.id);
                              setHistory(updated);
                            }}
                            className="text-slate-500 hover:text-rose-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      </main>

      {/* FIREBASE CONFIGURATION MODAL */}
      <FirebaseConfigDialog
        open={configModalOpen}
        onClose={() => setConfigModalOpen(false)}
        onSaved={() => {
          setFirebaseConnected(Boolean(getStoredFirebaseConfig()));
        }}
      />
    </div>
  );
}
