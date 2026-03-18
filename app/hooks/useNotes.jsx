import { useEffect, useMemo, useState } from "react";

const NOTES_KEY = "novoice_notes";
const PASSWORD_KEY = "novoice_pw";

function hashPassword(value) {
  return btoa(value);
}

export default function useNotes(showToast) {
  const [notes, setNotes] = useState(() => {
    if (typeof window === "undefined") return [];
    const notesStr = localStorage.getItem(NOTES_KEY);
    return notesStr ? JSON.parse(notesStr) : [];
  });
  const [search, setSearch] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [passwordEnabled, setPasswordEnabled] = useState(() => {
    if (typeof window === "undefined") return false;
    return !!localStorage.getItem(PASSWORD_KEY);
  });
  const [passwordHash, setPasswordHash] = useState(() => {
    if (typeof window === "undefined") return "";
    return localStorage.getItem(PASSWORD_KEY) || "";
  });
  const [isLocked, setIsLocked] = useState(() => {
    if (typeof window === "undefined") return false;
    return !!localStorage.getItem(PASSWORD_KEY);
  });

  useEffect(() => {
    if (!isLocked) {
      localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
    }
  }, [notes, isLocked]);

  const filteredNotes = useMemo(
    () =>
      notes.filter((note) =>
        note.text.toLowerCase().includes(search.toLowerCase()),
      ),
    [notes, search],
  );

  function loadNotesFromStorage() {
    const notesStr = localStorage.getItem(NOTES_KEY);
    setNotes(notesStr ? JSON.parse(notesStr) : []);
  }

  function handleUnlock() {
    if (!passwordEnabled || hashPassword(passwordInput) === passwordHash) {
      setIsLocked(false);
      loadNotesFromStorage();
      showToast("Berhasil membuka catatan.", "success");
      return true;
    }

    showToast("Password salah!", "error");
    return false;
  }

  function applyPassword(passwordValue) {
    if (passwordValue && passwordValue.trim()) {
      const hashed = hashPassword(passwordValue.trim());
      localStorage.setItem(PASSWORD_KEY, hashed);
      setPasswordEnabled(true);
      setPasswordHash(hashed);
      setIsLocked(true);
      setPasswordInput("");
      showToast("Password disimpan. Catatan terkunci.", "success");
      return;
    }

    localStorage.removeItem(PASSWORD_KEY);
    setPasswordEnabled(false);
    setPasswordHash("");
    showToast("Password tidak diaktifkan.", "info");
  }

  function saveNoteFromTranscript(transcript) {
    const text = transcript.trim();
    if (!text) {
      showToast("Catatan kosong!", "error");
      return false;
    }

    setNotes((prev) => [{ text, date: new Date().toLocaleString() }, ...prev]);
    showToast("Catatan berhasil disimpan.", "success");
    return true;
  }

  function editNote(index, newText) {
    setNotes((prev) =>
      prev.map((note, idx) =>
        idx === index ? { ...note, text: newText } : note,
      ),
    );
    showToast("Catatan diperbarui.", "success");
  }

  function deleteNote(index) {
    setNotes((prev) => prev.filter((_, idx) => idx !== index));
    showToast("Catatan dihapus.", "success");
  }

  function exportNotes() {
    if (!notes.length) {
      showToast("Belum ada catatan untuk diekspor.", "info");
      return;
    }

    const payload = {
      app: "novoice",
      version: 1,
      exportedAt: new Date().toISOString(),
      notes,
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    const dateStamp = new Date().toISOString().slice(0, 10);

    anchor.href = url;
    anchor.download = `novoice-backup-${dateStamp}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);

    showToast("Backup JSON berhasil diunduh.", "success");
  }

  return {
    notes,
    setNotes,
    search,
    setSearch,
    filteredNotes,
    passwordInput,
    setPasswordInput,
    passwordEnabled,
    passwordHash,
    isLocked,
    setIsLocked,
    handleUnlock,
    applyPassword,
    saveNoteFromTranscript,
    editNote,
    deleteNote,
    exportNotes,
  };
}
