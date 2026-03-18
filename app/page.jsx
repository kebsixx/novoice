"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AudioLines,
  Check,
  Copy,
  Download,
  KeyRound,
  LockKeyhole,
  Menu,
  Mic,
  Monitor,
  MoonStar,
  NotebookPen,
  Pencil,
  Save,
  Search,
  ShieldCheck,
  Square,
  Sun,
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
  const [mounted, setMounted] = useState(false);
  const recognitionRef = useRef(null);
  const toastTimerRef = useRef(null);
  const importInputRef = useRef(null);
  const menuRef = useRef(null);

  const [language, setLanguage] = useState("id-ID");
  const [transcript, setTranscript] = useState(() => {
    if (typeof window === "undefined") return "";
    return localStorage.getItem(TRANSCRIPT_DRAFT_KEY) || "";
  });
  const [isRecording, setIsRecording] = useState(false);
  const [themeMode, setThemeMode] = useState(() => {
    if (typeof window === "undefined") return "auto";
    const storedMode = localStorage.getItem(THEME_KEY);
    return ["light", "dark", "auto"].includes(storedMode) ? storedMode : "auto";
  });
  const [systemDark, setSystemDark] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  });
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isNotesPanelOpen, setIsNotesPanelOpen] = useState(false);

  const resolvedTheme = useMemo(() => {
    if (themeMode === "auto") {
      return systemDark ? "dark" : "light";
    }
    return themeMode;
  }, [themeMode, systemDark]);

  const isDark = resolvedTheme === "dark";

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handleChange = (event) => setSystemDark(event.matches);
    mediaQuery.addEventListener("change", handleChange);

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
    localStorage.setItem(THEME_KEY, themeMode);
  }, [themeMode]);

  useEffect(() => {
    if (transcript.trim()) {
      localStorage.setItem(TRANSCRIPT_DRAFT_KEY, transcript);
      return;
    }
    localStorage.removeItem(TRANSCRIPT_DRAFT_KEY);
  }, [transcript]);

  useEffect(() => {
    if (!isSettingsOpen) return;

    const onClickOutside = (event) => {
      if (!menuRef.current) return;
      if (!menuRef.current.contains(event.target)) {
        setIsSettingsOpen(false);
      }
    };

    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, [isSettingsOpen]);

  function showToast(message, type = "info") {
    setToast({ message, type });
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2200);
  }

  const {
    notes,
    setNotes,
    search,
    setSearch,
    filteredNotes,
    passwordInput,
    setPasswordInput,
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
      setTranscript((prev) => (prev ? `${prev}\n${resultText}` : resultText));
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

    recognition.start();
    setIsRecording(true);
  }

  function handleStop() {
    if (recognitionRef.current && isRecording) {
      recognitionRef.current.stop();
      setIsRecording(false);
    }
  }

  function handleSaveNote() {
    const saved = saveNoteFromTranscript(transcript);
    if (saved) {
      setTranscript("");
    }
  }

  function handleCopyTranscript() {
    const text = transcript.trim();
    if (!text) {
      showToast("Belum ada teks untuk disalin.", "error");
      return;
    }

    navigator.clipboard
      .writeText(text)
      .then(() => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1200);
        showToast("Teks berhasil disalin.", "success");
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

  function loadNoteToEditor(noteText) {
    setTranscript(noteText);
    setIsNotesPanelOpen(false);
    showToast("Catatan dimuat ke editor.", "info");
  }

  const transcriptWordCount = transcript.trim()
    ? transcript.trim().split(/\s+/).length
    : 0;
  const transcriptCharCount = transcript.length;

  if (!mounted) return null;

  return (
    <main
      className={[
        "fixed inset-0 flex flex-col overflow-hidden antialiased transition-colors duration-200",
        isDark ? "bg-slate-950 text-slate-100" : "bg-slate-50 text-slate-900",
      ].join(" ")}>
      {/* HEADER: FIXED & TOP */}
      <header
        className={[
          "fixed top-0 inset-x-0 px-4 pt-3 pb-8 sm:px-6 z-20 pointer-events-none",
          isDark
            ? "bg-gradient-to-b from-slate-950 via-slate-950/90 to-transparent"
            : "bg-gradient-to-b from-slate-50 via-slate-50/90 to-transparent",
        ].join(" ")}>
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between pointer-events-auto">
          <div className="flex items-center gap-3">
            <span
              className={[
                "flex h-10 w-10 items-center justify-center rounded-xl",
                isDark
                  ? "bg-indigo-500/20 text-indigo-400"
                  : "bg-indigo-100 text-indigo-600",
              ].join(" ")}>
              <NotebookPen className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-base font-bold leading-tight">novoice</h1>
              <p
                className={
                  isDark ? "text-xs text-slate-400" : "text-xs text-slate-500"
                }>
                {notes.length} catatan
              </p>
            </div>
          </div>

          {!isLocked ? (
            <div className="relative flex items-center gap-2" ref={menuRef}>
              <button
                onClick={() => setIsNotesPanelOpen(true)}
                className={[
                  "inline-flex items-center rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  isDark
                    ? "text-slate-300 hover:bg-slate-800"
                    : "text-slate-700 hover:bg-slate-100",
                ].join(" ")}>
                Notes
              </button>

              <button
                onClick={() => setIsSettingsOpen((prev) => !prev)}
                className={[
                  "inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors",
                  isDark
                    ? "text-slate-300 hover:bg-slate-800"
                    : "text-slate-700 hover:bg-slate-100",
                ].join(" ")}
                aria-label="Menu pengaturan">
                <Menu className="h-4.5 w-4.5" />
              </button>

              {isSettingsOpen ? (
                <div
                  className={[
                    "absolute top-12 right-0 z-40 w-52 rounded-xl border p-1.5 shadow-lg",
                    isDark
                      ? "border-slate-700 bg-slate-900 shadow-black/50"
                      : "border-slate-200 bg-white shadow-slate-200/50",
                  ].join(" ")}>
                  <button
                    onClick={() => {
                      setIsSettingsOpen(false);
                      handleThemeToggle();
                    }}
                    className={[
                      "inline-flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-sm",
                      isDark
                        ? "text-slate-200 hover:bg-slate-800"
                        : "text-slate-700 hover:bg-slate-100",
                    ].join(" ")}>
                    {themeMode === "auto" ? (
                      <Monitor className="h-4 w-4" />
                    ) : themeMode === "dark" ? (
                      <Sun className="h-4 w-4" />
                    ) : (
                      <MoonStar className="h-4 w-4" />
                    )}
                    Theme: {getThemeButtonText(themeMode)}
                  </button>

                  <button
                    onClick={() => {
                      setIsSettingsOpen(false);
                      handleSetupPassword();
                    }}
                    className={[
                      "inline-flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-sm",
                      isDark
                        ? "text-slate-200 hover:bg-slate-800"
                        : "text-slate-700 hover:bg-slate-100",
                    ].join(" ")}>
                    <ShieldCheck className="h-4 w-4" />
                    Atur Password
                  </button>

                  <button
                    onClick={() => {
                      setIsSettingsOpen(false);
                      exportNotes();
                    }}
                    className={[
                      "inline-flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-sm",
                      isDark
                        ? "text-slate-200 hover:bg-slate-800"
                        : "text-slate-700 hover:bg-slate-100",
                    ].join(" ")}>
                    <Download className="h-4 w-4" />
                    Export JSON
                  </button>

                  <button
                    onClick={() => {
                      setIsSettingsOpen(false);
                      handleOpenImport();
                    }}
                    className={[
                      "inline-flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-sm",
                      isDark
                        ? "text-slate-200 hover:bg-slate-800"
                        : "text-slate-700 hover:bg-slate-100",
                    ].join(" ")}>
                    <Upload className="h-4 w-4" />
                    Import JSON
                  </button>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      </header>

      {/* BODY: SCROLLABLE AREA */}
      {isLocked ? (
        <section className="flex-1 flex flex-col items-center justify-center p-4 z-10">
          <div
            className={[
              "w-full max-w-sm rounded-2xl border p-6 text-center shadow-xl",
              isDark
                ? "border-slate-800 bg-slate-900 shadow-black/50"
                : "border-slate-200 bg-white shadow-slate-200/50",
            ].join(" ")}>
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-400">
              <LockKeyhole className="h-6 w-6" />
            </div>
            <h2 className="mb-2 text-lg font-semibold">Aplikasi Terkunci</h2>
            <p
              className={[
                "mb-6 text-sm",
                isDark ? "text-slate-400" : "text-slate-500",
              ].join(" ")}>
              Masukkan password untuk membuka catatan kamu.
            </p>

            <div className="flex flex-col gap-3">
              <input
                type="password"
                value={passwordInput}
                onChange={(event) => setPasswordInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    handleUnlock();
                  }
                }}
                placeholder="Masukkan password"
                className={[
                  "w-full rounded-xl border px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500",
                  isDark
                    ? "border-slate-700 bg-slate-950 text-slate-100 placeholder:text-slate-500"
                    : "border-slate-200 bg-white text-slate-900 placeholder:text-slate-400",
                ].join(" ")}
              />
              <button
                onClick={handleUnlock}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-medium text-white transition-colors hover:bg-indigo-700">
                <KeyRound className="h-4 w-4" />
                Buka
              </button>
            </div>
          </div>
        </section>
      ) : (
        <>
          <section className="flex-1 relative w-full h-full max-w-5xl mx-auto overflow-hidden">
            <textarea
              value={transcript}
              onChange={(event) => setTranscript(event.target.value)}
              placeholder="Mulai rekam suara atau ketik catatan di sini..."
              aria-label="Editor catatan"
              className={[
                "absolute inset-0 w-full h-full resize-none overflow-y-auto bg-transparent px-4 sm:px-6 pt-24 pb-48 sm:pt-28 sm:pb-52 text-base leading-relaxed outline-none",
                isDark
                  ? "text-slate-100 placeholder:text-slate-500"
                  : "text-slate-900 placeholder:text-slate-400",
              ].join(" ")}
            />
          </section>

          {/* FOOTER: GRADIENT BLUR */}
          <footer
            className={[
              "fixed bottom-0 inset-x-0 px-4 pb-4 pt-12 sm:pb-6 sm:pt-16 z-20 pointer-events-none",
              isDark
                ? "bg-gradient-to-t from-slate-950 via-slate-950/90 to-transparent"
                : "bg-gradient-to-t from-slate-50 via-slate-50/90 to-transparent",
            ].join(" ")}>
            <div className="mx-auto w-full max-w-5xl relative pointer-events-auto">
              {/* FLOATING RECORD BUTTON */}
              <div className="absolute left-1/2 -top-10 -translate-x-1/2 sm:-top-12">
                <button
                  onClick={isRecording ? handleStop : handleStart}
                  className={[
                    "flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-full text-white shadow-xl transition-all hover:scale-105 active:scale-95",
                    isRecording
                      ? "bg-rose-600 hover:bg-rose-700 shadow-rose-600/40"
                      : "bg-indigo-600 hover:bg-indigo-700 shadow-indigo-600/40",
                  ].join(" ")}>
                  {isRecording ? (
                    <AudioLines className="h-8 w-8 sm:h-10 sm:w-10 animate-pulse" />
                  ) : (
                    <Mic className="h-7 w-7 sm:h-8 sm:w-8" />
                  )}
                </button>
              </div>

              <div className="flex items-center justify-between mt-2">
                <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-3">
                  <div className="relative">
                    <select
                      value={language}
                      onChange={(event) => setLanguage(event.target.value)}
                      aria-label="Pilih bahasa"
                      className={[
                        "appearance-none rounded-full px-3 py-1.5 pr-7 text-[11px] sm:text-xs font-medium outline-none cursor-pointer transition-colors",
                        isDark
                          ? "bg-slate-800 text-slate-200 hover:bg-slate-700"
                          : "bg-white text-slate-700 hover:bg-slate-100 shadow-sm border border-slate-200",
                      ].join(" ")}>
                      <option value="id-ID">Indonesia</option>
                      <option value="en-US">English</option>
                    </select>
                    <div className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2">
                      <svg
                        className="h-3 w-3 opacity-50"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M19 9l-7 7-7-7"
                        />
                      </svg>
                    </div>
                  </div>

                  <span
                    className={
                      isDark
                        ? "text-[10px] sm:text-[11px] text-slate-500"
                        : "text-[10px] sm:text-[11px] text-slate-400"
                    }>
                    {transcriptWordCount} kata • {transcriptCharCount} kar
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleCopyTranscript}
                    className={[
                      "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 sm:px-3 sm:py-2 text-xs sm:text-sm font-medium transition-colors",
                      isDark
                        ? "border border-slate-700 text-slate-300 hover:bg-slate-800"
                        : "border border-slate-200 text-slate-600 hover:bg-slate-100",
                    ].join(" ")}>
                    {copied ? (
                      <Check className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    ) : (
                      <Copy className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    )}
                    <span className="hidden sm:inline">
                      {copied ? "Tersalin" : "Copy"}
                    </span>
                  </button>

                  <button
                    onClick={handleSaveNote}
                    className={[
                      "inline-flex items-center gap-1.5 rounded-lg border border-transparent px-3 py-1.5 sm:px-4 sm:py-2 text-xs sm:text-sm font-medium transition-colors",
                      isDark
                        ? "bg-slate-100 text-slate-900 hover:bg-slate-200"
                        : "bg-slate-900 text-white hover:bg-slate-800",
                    ].join(" ")}>
                    <Save className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    <span className="hidden sm:inline">Simpan</span>
                  </button>
                </div>
              </div>
            </div>
          </footer>
        </>
      )}

      {/* HIDDEN INPUTS & MODALS */}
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

      {/* SIDEBAR COMPONENT */}
      {!isLocked ? (
        <>
          <div
            className={[
              "fixed inset-0 z-40 transition-opacity duration-300",
              isNotesPanelOpen
                ? "pointer-events-auto bg-black/40 opacity-100"
                : "pointer-events-none opacity-0",
            ].join(" ")}
            onClick={() => setIsNotesPanelOpen(false)}
          />

          <aside
            className={[
              "fixed top-0 right-0 z-50 h-full w-full max-w-md border-l p-4 shadow-2xl transition-transform duration-300 ease-in-out",
              isNotesPanelOpen ? "translate-x-0" : "translate-x-full",
              isDark
                ? "border-slate-800 bg-slate-950 text-slate-100"
                : "border-slate-200 bg-white text-slate-800",
            ].join(" ")}>
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold">Catatan</h2>
                <p
                  className={
                    isDark ? "text-sm text-slate-400" : "text-sm text-slate-500"
                  }>
                  Total: {notes.length}
                </p>
              </div>
              <button
                onClick={() => setIsNotesPanelOpen(false)}
                className={[
                  "inline-flex h-9 w-9 items-center justify-center rounded-xl border transition-colors",
                  isDark
                    ? "border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100",
                ].join(" ")}
                aria-label="Tutup panel catatan">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="relative mb-4">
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
                  "w-full rounded-xl border py-2.5 pr-3 pl-9 text-sm outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500",
                  isDark
                    ? "border-slate-700 bg-slate-900 text-slate-100 placeholder:text-slate-500"
                    : "border-slate-300 bg-slate-50 text-slate-900 placeholder:text-slate-400",
                ].join(" ")}
              />
            </div>

            <ul className="h-[calc(100%-140px)] space-y-3 overflow-y-auto pr-2">
              {filteredNotes.map((note, index) => (
                <li
                  key={`${note.date}-${index}`}
                  className={[
                    "rounded-xl border p-3.5 transition-colors",
                    isDark
                      ? "border-slate-800 bg-slate-900 hover:border-slate-700"
                      : "border-slate-200 bg-slate-50 hover:border-slate-300",
                  ].join(" ")}>
                  <button
                    onClick={() => loadNoteToEditor(note.text)}
                    className="w-full text-left">
                    <p className="max-h-12 overflow-hidden text-sm leading-relaxed">
                      {note.text}
                    </p>
                  </button>
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <p
                      className={
                        isDark
                          ? "text-xs text-slate-500"
                          : "text-xs text-slate-400"
                      }>
                      {note.date}
                    </p>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleEditNote(index)}
                        className={[
                          "inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium transition-colors",
                          isDark
                            ? "bg-slate-800 text-slate-300 hover:bg-slate-700"
                            : "bg-white text-slate-600 hover:bg-slate-200 border border-slate-200",
                        ].join(" ")}>
                        <Pencil className="h-3 w-3" /> Edit
                      </button>
                      <button
                        onClick={() => handleDeleteNote(index)}
                        className={[
                          "inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium transition-colors",
                          isDark
                            ? "bg-rose-500/10 text-rose-400 hover:bg-rose-500/20"
                            : "bg-rose-50 text-rose-600 hover:bg-rose-100 border border-rose-100",
                        ].join(" ")}>
                        <Trash2 className="h-3 w-3" /> Hapus
                      </button>
                    </div>
                  </div>
                </li>
              ))}

              {!filteredNotes.length ? (
                <li
                  className={[
                    "rounded-xl border border-dashed p-6 text-center text-sm",
                    isDark
                      ? "border-slate-700 text-slate-500"
                      : "border-slate-300 text-slate-500",
                  ].join(" ")}>
                  Tidak ada catatan.
                </li>
              ) : null}
            </ul>
          </aside>
        </>
      ) : null}
    </main>
  );
}
