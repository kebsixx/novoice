"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AudioLines,
  Check,
  Copy,
  Download,
  FileText,
  Filter,
  KeyRound,
  Languages,
  LockKeyhole,
  Mic,
  Monitor,
  MoonStar,
  PanelLeft,
  NotebookPen,
  Pencil,
  Save,
  Search,
  ShieldCheck,
  Sparkles,
  Square,
  Sun,
  Timer,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import AppDialog from "./components/AppDialog";
import AppToast from "./components/AppToast";
import useDialog from "./hooks/useDialog";
import useNotes from "./hooks/useNotes";

const THEME_KEY = "novoice_theme";
const TRANSCRIPT_DRAFT_KEY = "novoice_transcript_draft";

function getNextThemeMode(mode) {
  if (mode === "auto") return "light";
  if (mode === "light") return "dark";
  return "auto";
}

function getThemeButtonText(mode) {
  if (mode === "auto") return "Auto";
  if (mode === "dark") return "Light";
  return "Dark";
}

export default function HomePage() {
  const recognitionRef = useRef(null);
  const toastTimerRef = useRef(null);
  const importInputRef = useRef(null);
  const drawerTouchStartXRef = useRef(null);
  const drawerSwipeStartedAtRef = useRef(0);
  const [language, setLanguage] = useState("id-ID");
  const [transcript, setTranscript] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [themeMode, setThemeMode] = useState("auto");
  const [systemDark, setSystemDark] = useState(false);
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState(null);
  const [isMobileNotesOpen, setIsMobileNotesOpen] = useState(false);
  const [mobileDrawerWidth, setMobileDrawerWidth] = useState(320);
  const [drawerDragMode, setDrawerDragMode] = useState(null);
  const [drawerDragDistance, setDrawerDragDistance] = useState(0);

  const resolvedTheme = useMemo(() => {
    if (themeMode === "auto") {
      return systemDark ? "dark" : "light";
    }
    return themeMode;
  }, [themeMode, systemDark]);

  const isDark = resolvedTheme === "dark";

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handleChange = (event) => setSystemDark(event.matches);

    setSystemDark(mediaQuery.matches);
    mediaQuery.addEventListener("change", handleChange);

    const storedMode = localStorage.getItem(THEME_KEY);
    const validMode = ["light", "dark", "auto"].includes(storedMode)
      ? storedMode
      : "auto";
    setThemeMode(validMode);
    localStorage.setItem(THEME_KEY, validMode);

    const storedDraft = localStorage.getItem(TRANSCRIPT_DRAFT_KEY);
    if (storedDraft) {
      setTranscript(storedDraft);
    }

    return () => {
      mediaQuery.removeEventListener("change", handleChange);
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);

  useEffect(() => {
    if (transcript.trim()) {
      localStorage.setItem(TRANSCRIPT_DRAFT_KEY, transcript);
      return;
    }
    localStorage.removeItem(TRANSCRIPT_DRAFT_KEY);
  }, [transcript]);

  useEffect(() => {
    const updateDrawerWidth = () => {
      setMobileDrawerWidth(Math.min(window.innerWidth * 0.86, 384));
    };

    updateDrawerWidth();
    window.addEventListener("resize", updateDrawerWidth);

    return () => {
      window.removeEventListener("resize", updateDrawerWidth);
    };
  }, []);

  function showToast(message, type = "info") {
    setToast({ message, type });
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2200);
  }

  function triggerHaptic(duration = 10) {
    if (typeof navigator === "undefined" || !navigator.vibrate) return;
    navigator.vibrate(duration);
  }

  const {
    notes,
    setNotes,
    search,
    setSearch,
    filteredNotes,
    passwordInput,
    setPasswordInput,
    passwordEnabled,
    isLocked,
    handleUnlock,
    applyPassword,
    saveNoteFromTranscript,
    editNote,
    deleteNote,
    exportNotes,
  } = useNotes(showToast);

  const {
    dialog,
    dialogDragY,
    isDialogDragging,
    closeDialog,
    openConfirmDialog,
    openInputDialog,
    updateDialogInput,
    handleDialogConfirm,
    handleDialogTouchStart,
    handleDialogTouchMove,
    handleDialogTouchEnd,
  } = useDialog(showToast);

  function setupRecognition() {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      showToast("Browser tidak mendukung Speech Recognition.", "error");
      return null;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = language;
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onresult = (event) => {
      const resultText = event.results?.[0]?.[0]?.transcript || "";
      setTranscript(resultText);
      setIsRecording(false);
    };

    recognition.onerror = (event) => {
      showToast(`Error rekaman: ${event.error}`, "error");
      setIsRecording(false);
    };

    recognition.onend = () => {
      setIsRecording(false);
    };

    recognitionRef.current = recognition;
    return recognition;
  }

  function handleStart() {
    const recognition = setupRecognition();
    if (!recognition) return;

    setTranscript("");
    recognition.start();
    setIsRecording(true);
    triggerHaptic(20);
  }

  function handleStop() {
    if (recognitionRef.current && isRecording) {
      recognitionRef.current.stop();
      setIsRecording(false);
      triggerHaptic([18, 30, 18]);
    }
  }

  function handleSaveNote() {
    const saved = saveNoteFromTranscript(transcript);
    if (saved) {
      setTranscript("");
      triggerHaptic([12, 24, 12]);
    }
  }

  function handleCopyTranscript() {
    const text = transcript.trim();
    if (!text) {
      showToast("Belum ada transkrip untuk disalin.", "error");
      return;
    }

    navigator.clipboard
      .writeText(text)
      .then(() => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1200);
        showToast("Transkrip berhasil disalin.", "success");
      })
      .catch(() => {
        showToast("Gagal menyalin teks.", "error");
      });
  }

  function handleEditNote(index) {
    openInputDialog({
      title: "Edit Catatan",
      message: "Perbarui isi catatan kamu.",
      placeholder: "Tulis catatan...",
      initialValue: notes[index]?.text || "",
      confirmText: "Simpan",
      onConfirm: (newText) => {
        editNote(index, newText);
      },
    });
  }

  function handleDeleteNote(index) {
    openConfirmDialog({
      title: "Hapus Catatan",
      message: "Catatan yang dihapus tidak bisa dikembalikan.",
      confirmText: "Hapus",
      destructive: true,
      onConfirm: () => {
        deleteNote(index);
      },
    });
  }

  function handleSetupPassword() {
    openInputDialog({
      title: "Atur Password",
      message: "Kosongkan untuk menonaktifkan password.",
      placeholder: "Masukkan password baru",
      inputType: "password",
      initialValue: "",
      confirmText: "Terapkan",
      allowEmpty: true,
      onConfirm: (pw) => {
        applyPassword(pw);
      },
    });
  }

  function handleThemeToggle() {
    const nextMode = getNextThemeMode(themeMode);
    setThemeMode(nextMode);
    localStorage.setItem(THEME_KEY, nextMode);
  }

  function handleExportNotes() {
    exportNotes();
  }

  function handleOpenImport() {
    if (importInputRef.current) {
      importInputRef.current.value = "";
      importInputRef.current.click();
    }
  }

  function handleImportNotes(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();

    reader.onload = () => {
      try {
        const raw = JSON.parse(String(reader.result || "{}"));
        const importedNotes = Array.isArray(raw)
          ? raw
          : Array.isArray(raw.notes)
            ? raw.notes
            : null;

        if (!importedNotes) {
          showToast("Format JSON tidak valid untuk backup catatan.", "error");
          return;
        }

        const cleanedNotes = importedNotes
          .filter(
            (item) =>
              item &&
              typeof item.text === "string" &&
              typeof item.date === "string" &&
              item.text.trim().length > 0,
          )
          .map((item) => ({
            text: item.text.trim(),
            date: item.date,
          }));

        if (!cleanedNotes.length) {
          showToast("Data catatan kosong atau tidak valid.", "error");
          return;
        }

        setNotes(cleanedNotes);
        showToast(
          `Import berhasil (${cleanedNotes.length} catatan).`,
          "success",
        );
      } catch {
        showToast("Gagal membaca file JSON.", "error");
      }
    };

    reader.onerror = () => {
      showToast("Gagal membaca file yang dipilih.", "error");
    };

    reader.readAsText(file);
  }

  function handleOpenNoteFromDrawer(noteText) {
    setTranscript(noteText);
    setIsMobileNotesOpen(false);
    setDrawerDragMode(null);
    setDrawerDragDistance(0);
    drawerTouchStartXRef.current = null;
    drawerSwipeStartedAtRef.current = 0;
    triggerHaptic(10);
    showToast("Catatan dimuat ke editor.", "info");
  }

  function startOpenDrawerSwipe(event) {
    if (window.innerWidth >= 640 || isMobileNotesOpen) return;
    drawerTouchStartXRef.current = event.touches[0]?.clientX ?? null;
    drawerSwipeStartedAtRef.current = Date.now();
    setDrawerDragMode("open");
    setDrawerDragDistance(0);
  }

  function startCloseDrawerSwipe(event) {
    if (window.innerWidth >= 640 || !isMobileNotesOpen) return;
    drawerTouchStartXRef.current = event.touches[0]?.clientX ?? null;
    drawerSwipeStartedAtRef.current = Date.now();
    setDrawerDragMode("close");
    setDrawerDragDistance(0);
  }

  function handleDrawerSwipeMove(event) {
    if (!drawerDragMode || drawerTouchStartXRef.current === null) return;

    const currentX = event.touches[0]?.clientX ?? drawerTouchStartXRef.current;
    if (drawerDragMode === "open") {
      const distance = Math.max(0, currentX - drawerTouchStartXRef.current);
      setDrawerDragDistance(Math.min(distance, mobileDrawerWidth));
      return;
    }

    const distance = Math.max(0, drawerTouchStartXRef.current - currentX);
    setDrawerDragDistance(Math.min(distance, mobileDrawerWidth));
  }

  function endDrawerSwipe() {
    if (!drawerDragMode) return;

    const threshold = mobileDrawerWidth * 0.28;
    const elapsedMs = Math.max(1, Date.now() - drawerSwipeStartedAtRef.current);
    const velocityPxPerSec = (drawerDragDistance / elapsedMs) * 1000;
    const fastFlick = velocityPxPerSec > 650 && drawerDragDistance > 24;

    if (drawerDragMode === "open") {
      const shouldOpen = drawerDragDistance > threshold || fastFlick;
      setIsMobileNotesOpen(shouldOpen);
      if (shouldOpen) {
        triggerHaptic(10);
      }
    } else {
      const shouldClose = drawerDragDistance > threshold || fastFlick;
      setIsMobileNotesOpen(!shouldClose);
      if (shouldClose) {
        triggerHaptic(10);
      }
    }

    drawerTouchStartXRef.current = null;
    drawerSwipeStartedAtRef.current = 0;
    setDrawerDragMode(null);
    setDrawerDragDistance(0);
  }

  const drawerTransform = (() => {
    if (drawerDragMode === "open" && !isMobileNotesOpen) {
      return -mobileDrawerWidth + drawerDragDistance;
    }
    if (drawerDragMode === "close" && isMobileNotesOpen) {
      return -drawerDragDistance;
    }
    return isMobileNotesOpen ? 0 : -mobileDrawerWidth;
  })();

  const drawerOverlayOpacity = (() => {
    if (drawerDragMode === "open" && !isMobileNotesOpen) {
      return (drawerDragDistance / mobileDrawerWidth) * 0.35;
    }
    if (drawerDragMode === "close" && isMobileNotesOpen) {
      return (1 - drawerDragDistance / mobileDrawerWidth) * 0.35;
    }
    return isMobileNotesOpen ? 0.35 : 0;
  })();

  const transcriptWordCount = transcript.trim()
    ? transcript.trim().split(/\s+/).length
    : 0;
  const transcriptCharCount = transcript.length;
  const recordingStatusText = isRecording ? "Sedang merekam" : "Siap merekam";

  return (
    <main
      className={[
        "relative min-h-screen overflow-hidden px-3 py-6 antialiased transition-colors sm:px-4 sm:py-10",
        !isLocked ? "pb-28 sm:pb-10" : "",
        isDark
          ? "bg-linear-to-b from-slate-950 to-slate-900 text-slate-200"
          : "bg-linear-to-b from-slate-50 to-slate-100 text-slate-800",
      ].join(" ")}>
      <div
        className={[
          "pointer-events-none absolute -top-16 -left-20 hidden h-64 w-64 rounded-full blur-3xl sm:block",
          isDark ? "bg-indigo-500/20" : "bg-indigo-300/40",
        ].join(" ")}
      />
      <div
        className={[
          "pointer-events-none absolute -right-16 bottom-0 hidden h-64 w-64 rounded-full blur-3xl sm:block",
          isDark ? "bg-cyan-500/10" : "bg-cyan-300/40",
        ].join(" ")}
      />

      <div
        className={[
          "relative mx-auto w-full max-w-4xl rounded-xl border p-3 shadow-lg sm:rounded-3xl sm:p-6 sm:shadow-xl sm:backdrop-blur-sm md:p-8",
          isDark
            ? "border-slate-700/80 bg-slate-900/85"
            : "border-white/70 bg-white/90",
        ].join(" ")}>
        <div
          className={[
            "mb-6 flex flex-col gap-4 border-b pb-5 sm:flex-row sm:items-center sm:justify-between",
            isDark ? "border-slate-700/80" : "border-slate-200",
          ].join(" ")}>
          <div className="flex items-start gap-3">
            <div
              className={[
                "mt-1 rounded-xl p-2",
                isDark
                  ? "bg-indigo-500/20 text-indigo-100"
                  : "bg-indigo-100 text-indigo-700",
              ].join(" ")}>
              <NotebookPen className="h-5 w-5" />
            </div>
            <div>
              <h1
                className={[
                  "text-2xl font-bold tracking-tight",
                  isDark ? "text-slate-100" : "text-slate-900",
                ].join(" ")}>
                novoice
              </h1>
              <p
                className={
                  isDark
                    ? "hidden text-sm text-slate-400 sm:block"
                    : "hidden text-sm text-slate-600 sm:block"
                }>
                Catatan suara cepat, aman, dan rapi.
              </p>
            </div>
          </div>

          <div className="flex w-full items-center gap-2 self-start sm:w-auto sm:self-auto">
            {!isLocked ? (
              <button
                onClick={() => {
                  setIsMobileNotesOpen(true);
                  setDrawerDragMode(null);
                  setDrawerDragDistance(0);
                  drawerTouchStartXRef.current = null;
                  drawerSwipeStartedAtRef.current = 0;
                  triggerHaptic(10);
                }}
                className={[
                  "inline-flex items-center justify-center rounded-xl border p-2.5 sm:hidden",
                  isDark
                    ? "border-slate-600 bg-slate-800 text-slate-200"
                    : "border-slate-300 bg-white text-slate-700",
                ].join(" ")}
                aria-label="Buka daftar catatan">
                <PanelLeft className="h-4 w-4" />
              </button>
            ) : null}

            <span
              className={[
                "inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-medium sm:text-xs",
                isDark
                  ? "bg-emerald-500/15 text-emerald-200"
                  : "bg-emerald-100 text-emerald-700",
              ].join(" ")}>
              <ShieldCheck className="h-3.5 w-3.5" />
              {passwordEnabled ? "Terkunci" : "Tidak terkunci"}
            </span>

            <button
              onClick={handleThemeToggle}
              className={[
                "ml-auto inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition duration-200 active:scale-[0.98]",
                isDark
                  ? "border-slate-600 bg-slate-800 text-slate-200 hover:bg-slate-700"
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100",
              ].join(" ")}>
              {themeMode === "auto" ? (
                <Monitor className="h-4 w-4" />
              ) : themeMode === "dark" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <MoonStar className="h-4 w-4" />
              )}
              {getThemeButtonText(themeMode)}
            </button>
          </div>
        </div>

        <div className="mb-4 grid gap-2 sm:hidden">
          <div
            className={[
              "flex items-center justify-between rounded-xl border px-3 py-2 text-xs",
              isDark
                ? "border-slate-700 bg-slate-800/70"
                : "border-slate-200 bg-slate-50/80",
            ].join(" ")}>
            <span className={isDark ? "text-slate-300" : "text-slate-600"}>
              Catatan
            </span>
            <span
              className={
                isDark
                  ? "font-semibold text-slate-100"
                  : "font-semibold text-slate-900"
              }>
              {notes.length}
            </span>
          </div>
          <div
            className={[
              "flex items-center justify-between rounded-xl border px-3 py-2 text-xs",
              isDark
                ? "border-slate-700 bg-slate-800/70"
                : "border-slate-200 bg-slate-50/80",
            ].join(" ")}>
            <span className={isDark ? "text-slate-300" : "text-slate-600"}>
              Status
            </span>
            <span
              className={
                isDark
                  ? "font-medium text-slate-100"
                  : "font-medium text-slate-800"
              }>
              {recordingStatusText}
            </span>
          </div>
        </div>

        <div className="mb-6 hidden gap-3 sm:grid sm:grid-cols-3">
          <div
            className={[
              "rounded-2xl border p-3",
              isDark
                ? "border-slate-700 bg-slate-800/70"
                : "border-slate-200 bg-slate-50/80",
            ].join(" ")}>
            <p
              className={
                isDark ? "text-xs text-slate-400" : "text-xs text-slate-500"
              }>
              Total Catatan
            </p>
            <div className="mt-1 flex items-center gap-2">
              <FileText
                className={
                  isDark ? "h-4 w-4 text-indigo-200" : "h-4 w-4 text-indigo-600"
                }
              />
              <p
                className={
                  isDark
                    ? "text-lg font-semibold text-slate-100"
                    : "text-lg font-semibold text-slate-900"
                }>
                {notes.length}
              </p>
            </div>
          </div>

          <div
            className={[
              "rounded-2xl border p-3",
              isDark
                ? "border-slate-700 bg-slate-800/70"
                : "border-slate-200 bg-slate-50/80",
            ].join(" ")}>
            <p
              className={
                isDark ? "text-xs text-slate-400" : "text-xs text-slate-500"
              }>
              Hasil Filter
            </p>
            <div className="mt-1 flex items-center gap-2">
              <Filter
                className={
                  isDark ? "h-4 w-4 text-cyan-200" : "h-4 w-4 text-cyan-700"
                }
              />
              <p
                className={
                  isDark
                    ? "text-lg font-semibold text-slate-100"
                    : "text-lg font-semibold text-slate-900"
                }>
                {filteredNotes.length}
              </p>
            </div>
          </div>

          <div
            className={[
              "rounded-2xl border p-3",
              isDark
                ? "border-slate-700 bg-slate-800/70"
                : "border-slate-200 bg-slate-50/80",
            ].join(" ")}>
            <p
              className={
                isDark ? "text-xs text-slate-400" : "text-xs text-slate-500"
              }>
              Status Rekam
            </p>
            <div className="mt-1 flex items-center gap-2">
              <span
                className={[
                  "relative inline-flex h-2.5 w-2.5 rounded-full",
                  isRecording ? "bg-rose-400" : "bg-emerald-400",
                ].join(" ")}>
                {isRecording ? (
                  <span className="absolute inset-0 animate-ping rounded-full bg-rose-400/80" />
                ) : null}
              </span>
              <p
                className={
                  isDark
                    ? "text-sm font-medium text-slate-200"
                    : "text-sm font-medium text-slate-700"
                }>
                {recordingStatusText}
              </p>
            </div>
          </div>
        </div>

        {isLocked ? (
          <div
            className={[
              "space-y-4 rounded-xl border p-3 sm:space-y-5 sm:rounded-2xl sm:p-5",
              isDark
                ? "border-slate-700 bg-slate-800/70"
                : "border-slate-200 bg-slate-50/80",
            ].join(" ")}>
            <p
              className={
                isDark
                  ? "flex items-center gap-2 text-sm text-slate-400"
                  : "flex items-center gap-2 text-sm text-slate-600"
              }>
              <LockKeyhole className="h-4 w-4" />
              Masukkan password jika proteksi aktif.
            </p>

            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                type="password"
                value={passwordInput}
                onChange={(event) => setPasswordInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    handleUnlock();
                  }
                }}
                placeholder="Masukkan password (opsional)"
                aria-label="Input password"
                className={[
                  "w-full rounded-lg border px-3 py-2 text-sm outline-none focus:ring-2",
                  isDark
                    ? "border-slate-600 bg-slate-700 text-slate-100 placeholder:text-slate-400 ring-indigo-300/70"
                    : "border-slate-300 bg-white placeholder:text-slate-400 ring-indigo-200",
                ].join(" ")}
              />
              <button
                onClick={handleUnlock}
                className={[
                  "inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-medium text-white transition duration-200 active:scale-[0.98] sm:w-auto",
                  isDark
                    ? "bg-indigo-500/90 hover:bg-indigo-400"
                    : "bg-indigo-600 hover:bg-indigo-700",
                ].join(" ")}>
                <KeyRound className="h-4 w-4" />
                Buka Catatan
              </button>
            </div>

            <button
              onClick={handleSetupPassword}
              className={[
                "inline-flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium transition duration-200 active:scale-[0.98] sm:w-auto",
                isDark
                  ? "border-slate-600 bg-slate-700 text-slate-100 hover:bg-slate-600"
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100",
              ].join(" ")}>
              <ShieldCheck className="h-4 w-4" />
              Atur Password
            </button>
          </div>
        ) : (
          <div className="space-y-5 sm:space-y-6">
            <div
              className={["space-y-3 sm:hidden", !isLocked ? "pb-36" : ""].join(
                " ",
              )}
              style={{
                paddingBottom: "calc(9rem + env(safe-area-inset-bottom))",
              }}>
              <div
                className={[
                  "rounded-2xl border p-3",
                  isDark
                    ? "border-slate-700 bg-slate-800/70"
                    : "border-slate-200 bg-white/90",
                ].join(" ")}>
                <div className="mb-2 flex items-center justify-between">
                  <p
                    className={
                      isDark
                        ? "text-sm font-medium text-slate-200"
                        : "text-sm font-medium text-slate-700"
                    }>
                    Transkripsi
                  </p>
                  <span
                    className={[
                      "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px]",
                      isDark
                        ? "bg-slate-700 text-slate-300"
                        : "bg-slate-100 text-slate-600",
                    ].join(" ")}>
                    <Timer className="h-3.5 w-3.5" />
                    {language}
                  </span>
                </div>

                <textarea
                  rows={7}
                  value={transcript}
                  onChange={(event) => setTranscript(event.target.value)}
                  placeholder="Hasil transkripsi suara..."
                  aria-label="Hasil transkripsi"
                  className={[
                    "w-full rounded-xl border px-3 py-3 text-sm outline-none",
                    isDark
                      ? "border-slate-600 bg-slate-700 text-slate-100 placeholder:text-slate-400"
                      : "border-slate-300 bg-slate-50 text-slate-800 placeholder:text-slate-400",
                  ].join(" ")}
                  readOnly
                />

                <div className="mt-2 flex items-center justify-between">
                  <p
                    className={
                      isDark
                        ? "text-xs text-slate-400"
                        : "text-xs text-slate-500"
                    }>
                    {transcriptWordCount} kata • {transcriptCharCount} karakter
                  </p>
                  <button
                    onClick={handleCopyTranscript}
                    className={[
                      "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium",
                      isDark
                        ? "border-slate-600 bg-slate-700 text-slate-200"
                        : "border-slate-300 bg-white text-slate-700",
                    ].join(" ")}>
                    {copied ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copied ? "Tersalin" : "Salin"}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <button
                  onClick={handleSetupPassword}
                  className={[
                    "inline-flex items-center justify-center gap-1 rounded-xl border px-3 py-2 text-xs font-medium",
                    isDark
                      ? "border-slate-600 bg-slate-800 text-slate-200"
                      : "border-slate-300 bg-white text-slate-700",
                  ].join(" ")}>
                  <ShieldCheck className="h-4 w-4" />
                  Kunci
                </button>
                <button
                  onClick={handleExportNotes}
                  className={[
                    "inline-flex items-center justify-center gap-1 rounded-xl border px-3 py-2 text-xs font-medium",
                    isDark
                      ? "border-slate-600 bg-slate-800 text-slate-200"
                      : "border-slate-300 bg-white text-slate-700",
                  ].join(" ")}>
                  <Download className="h-4 w-4" />
                  Export
                </button>
                <button
                  onClick={handleOpenImport}
                  className={[
                    "inline-flex items-center justify-center gap-1 rounded-xl border px-3 py-2 text-xs font-medium",
                    isDark
                      ? "border-slate-600 bg-slate-800 text-slate-200"
                      : "border-slate-300 bg-white text-slate-700",
                  ].join(" ")}>
                  <Upload className="h-4 w-4" />
                  Import
                </button>
              </div>
            </div>

            <div className="hidden space-y-5 sm:block sm:space-y-6">
              <div
                className={[
                  "space-y-3 rounded-xl border p-3 sm:rounded-2xl sm:p-4",
                  isDark
                    ? "border-slate-700 bg-slate-800/60"
                    : "border-slate-200 bg-slate-50/80",
                ].join(" ")}>
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Languages
                      className={
                        isDark
                          ? "h-4 w-4 text-slate-300"
                          : "h-4 w-4 text-slate-600"
                      }
                    />
                    <p
                      className={
                        isDark
                          ? "text-sm text-slate-300"
                          : "text-sm text-slate-600"
                      }>
                      Kontrol Rekaman
                    </p>
                  </div>

                  <span
                    className={[
                      "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs",
                      isDark
                        ? "bg-slate-700 text-slate-300"
                        : "bg-slate-200/80 text-slate-600",
                    ].join(" ")}>
                    <Timer className="h-3.5 w-3.5" />
                    {language}
                  </span>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <select
                    value={language}
                    onChange={(event) => setLanguage(event.target.value)}
                    aria-label="Pilih bahasa"
                    className={[
                      "w-full rounded-xl border px-3 py-2 text-sm outline-none focus:ring-2",
                      isDark
                        ? "border-slate-600 bg-slate-700 text-slate-100 ring-indigo-300/70"
                        : "border-slate-300 bg-white ring-indigo-200",
                    ].join(" ")}>
                    <option value="id-ID">Indonesia</option>
                    <option value="en-US">English</option>
                  </select>

                  <button
                    onClick={handleStart}
                    disabled={isRecording}
                    className={[
                      "inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-medium text-white transition duration-200 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50",
                      isDark
                        ? "bg-emerald-500/90 hover:bg-emerald-400"
                        : "bg-emerald-600 hover:bg-emerald-700",
                    ].join(" ")}>
                    <Mic className="h-4 w-4" />
                    Mulai Rekam
                  </button>

                  <button
                    onClick={handleStop}
                    disabled={!isRecording}
                    className={[
                      "inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-medium text-white transition duration-200 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50",
                      isDark
                        ? "bg-rose-500/90 enabled:hover:bg-rose-400"
                        : "bg-rose-600 enabled:hover:bg-rose-700",
                    ].join(" ")}>
                    <Square className="h-4 w-4" />
                    Stop
                  </button>
                </div>
              </div>

              <div
                className={[
                  "space-y-3 rounded-xl border p-3 sm:rounded-2xl sm:p-4",
                  isDark
                    ? "border-slate-700 bg-slate-800/60"
                    : "border-slate-200 bg-slate-50/80",
                ].join(" ")}>
                <div className="flex items-center justify-between gap-3">
                  <label
                    className={
                      isDark
                        ? "text-sm font-medium text-slate-200"
                        : "text-sm font-medium text-slate-700"
                    }>
                    Hasil Transkripsi
                  </label>
                  <span
                    className={[
                      "hidden items-center gap-1 rounded-full px-2.5 py-1 text-xs sm:inline-flex",
                      isDark
                        ? "bg-slate-700 text-slate-300"
                        : "bg-slate-200/80 text-slate-600",
                    ].join(" ")}>
                    <Sparkles className="h-3.5 w-3.5" />
                    {transcriptWordCount} kata • {transcriptCharCount} karakter
                  </span>
                </div>

                <textarea
                  rows={5}
                  value={transcript}
                  onChange={(event) => setTranscript(event.target.value)}
                  placeholder="Hasil transkripsi suara..."
                  aria-label="Hasil transkripsi"
                  className={[
                    "w-full rounded-xl border px-3 py-2 text-sm outline-none focus:ring-2",
                    isDark
                      ? "border-slate-600 bg-slate-700 text-slate-100 placeholder:text-slate-400 ring-indigo-300/70"
                      : "border-slate-300 bg-slate-50 placeholder:text-slate-400 ring-indigo-200 focus:bg-white",
                  ].join(" ")}
                  readOnly
                />

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={handleSaveNote}
                    className={[
                      "hidden items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition duration-200 active:scale-[0.98] sm:inline-flex",
                      isDark
                        ? "bg-slate-100 text-slate-900 hover:bg-white"
                        : "bg-slate-900 text-white hover:bg-slate-700",
                    ].join(" ")}>
                    <Save className="h-4 w-4" />
                    Simpan Catatan
                  </button>

                  <button
                    onClick={handleCopyTranscript}
                    className={[
                      "inline-flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium transition duration-200 active:scale-[0.98] sm:w-auto",
                      isDark
                        ? "border-slate-600 bg-slate-700 text-slate-100 hover:bg-slate-600"
                        : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100",
                    ].join(" ")}>
                    {copied ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                    {copied ? "Tersalin" : "Salin Teks"}
                  </button>
                </div>
              </div>

              <div
                className={[
                  "space-y-3 rounded-xl border p-3 sm:rounded-2xl sm:p-4",
                  isDark
                    ? "border-slate-700 bg-slate-800/60"
                    : "border-slate-200 bg-slate-50/80",
                ].join(" ")}>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <h2
                    className={
                      isDark
                        ? "text-lg font-semibold text-slate-100"
                        : "text-lg font-semibold text-slate-900"
                    }>
                    Daftar Catatan
                  </h2>
                  <div className="relative w-full sm:max-w-xs">
                    <Search
                      className={[
                        "pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2",
                        isDark ? "text-slate-400" : "text-slate-500",
                      ].join(" ")}
                    />
                    <input
                      type="text"
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Cari catatan..."
                      aria-label="Cari catatan"
                      className={[
                        "w-full rounded-xl border py-2 pr-3 pl-9 text-sm outline-none focus:ring-2",
                        isDark
                          ? "border-slate-600 bg-slate-700 text-slate-100 placeholder:text-slate-400 ring-indigo-300/70"
                          : "border-slate-300 bg-white placeholder:text-slate-400 ring-indigo-200",
                      ].join(" ")}
                    />
                  </div>
                  {search ? (
                    <button
                      onClick={() => setSearch("")}
                      className={[
                        "inline-flex items-center justify-center rounded-lg border px-3 py-2 text-xs font-medium transition",
                        isDark
                          ? "border-slate-600 bg-slate-700 text-slate-200 hover:bg-slate-600"
                          : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100",
                      ].join(" ")}>
                      Reset
                    </button>
                  ) : null}
                </div>

                <ul className="space-y-2.5">
                  {filteredNotes.map((note, index) => (
                    <li
                      key={`${note.date}-${index}`}
                      className={[
                        "flex flex-col gap-3 rounded-2xl border p-3 transition duration-200 hover:-translate-y-0.5 sm:flex-row sm:items-start sm:justify-between",
                        isDark
                          ? "border-slate-600 bg-slate-700/80"
                          : "border-slate-200 bg-white",
                      ].join(" ")}>
                      <span
                        className={
                          isDark
                            ? "text-sm text-slate-100"
                            : "text-sm text-slate-700"
                        }>
                        <span className="block leading-relaxed">
                          {note.text}
                        </span>
                        <small
                          className={
                            isDark
                              ? "mt-1 block text-slate-400"
                              : "mt-1 block text-slate-500"
                          }>
                          {note.date}
                        </small>
                      </span>
                      <span className="note-actions flex shrink-0 flex-wrap gap-1.5 sm:gap-0">
                        <button
                          onClick={() => handleEditNote(index)}
                          className={[
                            "inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium transition duration-200 active:scale-[0.98] sm:mr-1 sm:px-2.5",
                            isDark
                              ? "border border-slate-500 bg-slate-600 text-slate-100 hover:bg-slate-500"
                              : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-100",
                          ].join(" ")}>
                          <Pencil className="h-3.5 w-3.5" />
                          <span className="hidden sm:inline">Edit</span>
                        </button>
                        <button
                          onClick={() => handleDeleteNote(index)}
                          className={[
                            "inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium transition duration-200 active:scale-[0.98] sm:px-2.5",
                            isDark
                              ? "border border-rose-700 bg-rose-800/40 text-rose-100 hover:bg-rose-700/50"
                              : "border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100",
                          ].join(" ")}>
                          <Trash2 className="h-3.5 w-3.5" />
                          <span className="hidden sm:inline">Hapus</span>
                        </button>
                      </span>
                    </li>
                  ))}

                  {!filteredNotes.length ? (
                    <li
                      className={[
                        "rounded-2xl border border-dashed p-5 text-center text-sm",
                        isDark
                          ? "border-slate-600 text-slate-400"
                          : "border-slate-300 text-slate-500",
                      ].join(" ")}>
                      {notes.length
                        ? "Belum ada catatan yang cocok dengan pencarian."
                        : "Belum ada catatan. Mulai rekam lalu simpan untuk membuat catatan pertama."}
                    </li>
                  ) : null}
                </ul>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  onClick={handleExportNotes}
                  className={[
                    "inline-flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium transition duration-200 active:scale-[0.98] sm:w-auto",
                    isDark
                      ? "border-slate-600 bg-slate-700 text-slate-100 hover:bg-slate-600"
                      : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100",
                  ].join(" ")}>
                  <Download className="h-4 w-4" />
                  Export JSON
                </button>

                <button
                  onClick={handleOpenImport}
                  className={[
                    "inline-flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium transition duration-200 active:scale-[0.98] sm:w-auto",
                    isDark
                      ? "border-slate-600 bg-slate-700 text-slate-100 hover:bg-slate-600"
                      : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100",
                  ].join(" ")}>
                  <Upload className="h-4 w-4" />
                  Import JSON
                </button>

                <button
                  onClick={handleSetupPassword}
                  className={[
                    "inline-flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium transition duration-200 active:scale-[0.98] sm:w-auto",
                    isDark
                      ? "border-slate-600 bg-slate-700 text-slate-100 hover:bg-slate-600"
                      : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100",
                  ].join(" ")}>
                  <ShieldCheck className="h-4 w-4" />
                  Atur Password
                </button>
              </div>
            </div>
          </div>
        )}

        <input
          ref={importInputRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={handleImportNotes}
        />

        <AppToast toast={toast} isDark={isDark} />

        <AppDialog
          dialog={dialog}
          isDark={isDark}
          onClose={closeDialog}
          onConfirm={handleDialogConfirm}
          onInputChange={updateDialogInput}
          onTouchStart={handleDialogTouchStart}
          onTouchMove={handleDialogTouchMove}
          onTouchEnd={handleDialogTouchEnd}
          isDragging={isDialogDragging}
          dragY={dialogDragY}
        />

        {!isLocked ? (
          <>
            <div
              className={[
                "fixed inset-0 z-40 transition sm:hidden",
                isMobileNotesOpen || drawerDragMode === "open"
                  ? "pointer-events-auto bg-black/35 opacity-100"
                  : "pointer-events-none opacity-0",
              ].join(" ")}
              style={{ opacity: drawerOverlayOpacity }}
              onClick={() => {
                setIsMobileNotesOpen(false);
                setDrawerDragMode(null);
                setDrawerDragDistance(0);
                drawerTouchStartXRef.current = null;
                drawerSwipeStartedAtRef.current = 0;
                triggerHaptic(10);
              }}
            />

            {!isMobileNotesOpen ? (
              <div
                className="fixed inset-y-0 left-0 z-45 w-5 sm:hidden"
                onTouchStart={startOpenDrawerSwipe}
                onTouchMove={handleDrawerSwipeMove}
                onTouchEnd={endDrawerSwipe}
                onTouchCancel={endDrawerSwipe}
              />
            ) : null}

            <aside
              className={[
                "fixed top-0 left-0 z-50 h-full w-[86%] max-w-sm border-r p-3 sm:hidden",
                isDark
                  ? "border-slate-700 bg-slate-900 text-slate-100"
                  : "border-slate-200 bg-white text-slate-800",
              ].join(" ")}
              style={{
                transform: `translateX(${drawerTransform}px)`,
                transition: drawerDragMode
                  ? "none"
                  : "transform 200ms ease-out",
              }}
              onTouchStart={startCloseDrawerSwipe}
              onTouchMove={handleDrawerSwipeMove}
              onTouchEnd={endDrawerSwipe}
              onTouchCancel={endDrawerSwipe}>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-base font-semibold">Catatan</h2>
                <button
                  onClick={() => {
                    setIsMobileNotesOpen(false);
                    setDrawerDragMode(null);
                    setDrawerDragDistance(0);
                    drawerTouchStartXRef.current = null;
                    drawerSwipeStartedAtRef.current = 0;
                    triggerHaptic(10);
                  }}
                  className={[
                    "inline-flex items-center justify-center rounded-lg border p-2",
                    isDark
                      ? "border-slate-600 bg-slate-800 text-slate-200"
                      : "border-slate-300 bg-white text-slate-700",
                  ].join(" ")}
                  aria-label="Tutup sidebar">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="relative mb-3">
                <Search
                  className={[
                    "pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2",
                    isDark ? "text-slate-400" : "text-slate-500",
                  ].join(" ")}
                />
                <input
                  type="text"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Cari catatan..."
                  aria-label="Cari catatan"
                  className={[
                    "w-full rounded-xl border py-2 pr-3 pl-9 text-sm outline-none",
                    isDark
                      ? "border-slate-600 bg-slate-800 text-slate-100 placeholder:text-slate-400"
                      : "border-slate-300 bg-slate-50 text-slate-800 placeholder:text-slate-400",
                  ].join(" ")}
                />
              </div>

              <ul className="h-[calc(100%-136px)] space-y-2 overflow-y-auto pr-1">
                {filteredNotes.map((note, index) => (
                  <li key={`${note.date}-${index}`}>
                    <button
                      onClick={() => handleOpenNoteFromDrawer(note.text)}
                      className={[
                        "w-full rounded-xl border p-2.5 text-left",
                        isDark
                          ? "border-slate-700 bg-slate-800 hover:bg-slate-700"
                          : "border-slate-200 bg-slate-50 hover:bg-slate-100",
                      ].join(" ")}>
                      <p className="max-h-10 overflow-hidden text-sm leading-relaxed">
                        {note.text}
                      </p>
                      <p
                        className={
                          isDark
                            ? "mt-1 text-[11px] text-slate-400"
                            : "mt-1 text-[11px] text-slate-500"
                        }>
                        {note.date}
                      </p>
                    </button>
                  </li>
                ))}
                {!filteredNotes.length ? (
                  <li
                    className={[
                      "rounded-xl border border-dashed p-3 text-center text-xs",
                      isDark
                        ? "border-slate-600 text-slate-400"
                        : "border-slate-300 text-slate-500",
                    ].join(" ")}>
                    Tidak ada catatan.
                  </li>
                ) : null}
              </ul>
            </aside>

            <div
              className="fixed inset-x-0 bottom-4 z-50 flex items-end justify-center sm:hidden"
              style={{
                paddingBottom: "env(safe-area-inset-bottom)",
              }}>
              <button
                onClick={isRecording ? handleStop : handleStart}
                aria-label={isRecording ? "Stop rekam" : "Mulai rekam"}
                className={[
                  "relative inline-flex h-20 w-20 items-center justify-center rounded-full text-white shadow-2xl transition active:scale-95",
                  isRecording
                    ? "bg-rose-600"
                    : isDark
                      ? "bg-emerald-500"
                      : "bg-emerald-600",
                ].join(" ")}>
                {isRecording ? (
                  <>
                    <span className="novoice-voice-ring" />
                    <span className="novoice-voice-bars">
                      <AudioLines className="h-7 w-7" />
                    </span>
                  </>
                ) : (
                  <Mic className="h-8 w-8" />
                )}
              </button>

              <button
                onClick={handleSaveNote}
                aria-label="Simpan catatan"
                className={[
                  "absolute right-5 inline-flex h-12 w-12 items-center justify-center rounded-full border shadow-lg",
                  isDark
                    ? "border-slate-600 bg-slate-100 text-slate-900"
                    : "border-slate-200 bg-slate-900 text-white",
                ].join(" ")}>
                <Save className="h-5 w-5" />
              </button>

              <div className="absolute left-5">
                <select
                  value={language}
                  onChange={(event) => setLanguage(event.target.value)}
                  aria-label="Pilih bahasa"
                  className={[
                    "rounded-full border px-3 py-2 text-xs",
                    isDark
                      ? "border-slate-600 bg-slate-800 text-slate-100"
                      : "border-slate-300 bg-white text-slate-700",
                  ].join(" ")}>
                  <option value="id-ID">ID</option>
                  <option value="en-US">EN</option>
                </select>
              </div>
            </div>
          </>
        ) : null}
      </div>
    </main>
  );
}
