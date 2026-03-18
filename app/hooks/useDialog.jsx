import { useRef, useState } from "react";

export default function useDialog(showToast) {
  const dialogTouchStartYRef = useRef(null);
  const [dialog, setDialog] = useState(null);
  const [dialogDragY, setDialogDragY] = useState(0);
  const [isDialogDragging, setIsDialogDragging] = useState(false);

  function closeDialog() {
    setDialog(null);
    setDialogDragY(0);
    setIsDialogDragging(false);
    dialogTouchStartYRef.current = null;
  }

  function handleDialogTouchStart(event) {
    if (window.innerWidth >= 640) return;
    dialogTouchStartYRef.current = event.touches[0]?.clientY ?? null;
    setIsDialogDragging(true);
  }

  function handleDialogTouchMove(event) {
    if (!isDialogDragging || dialogTouchStartYRef.current === null) return;
    const currentY = event.touches[0]?.clientY ?? dialogTouchStartYRef.current;
    const nextDelta = Math.max(0, currentY - dialogTouchStartYRef.current);
    setDialogDragY(nextDelta);
  }

  function handleDialogTouchEnd() {
    if (!isDialogDragging) return;

    const shouldClose = dialogDragY > 110;
    setIsDialogDragging(false);
    dialogTouchStartYRef.current = null;

    if (shouldClose) {
      closeDialog();
      return;
    }

    setDialogDragY(0);
  }

  function openConfirmDialog({
    title,
    message,
    confirmText = "Lanjut",
    cancelText = "Batal",
    destructive = false,
    onConfirm,
  }) {
    setDialog({
      type: "confirm",
      title,
      message,
      confirmText,
      cancelText,
      destructive,
      onConfirm,
    });
  }

  function openInputDialog({
    title,
    message,
    placeholder,
    inputType = "text",
    initialValue = "",
    confirmText = "Simpan",
    cancelText = "Batal",
    allowEmpty = false,
    onConfirm,
  }) {
    setDialog({
      type: "input",
      title,
      message,
      placeholder,
      inputType,
      inputValue: initialValue,
      confirmText,
      cancelText,
      allowEmpty,
      onConfirm,
    });
  }

  function updateDialogInput(value) {
    setDialog((prev) => (prev ? { ...prev, inputValue: value } : prev));
  }

  function handleDialogConfirm() {
    if (!dialog) return;

    if (dialog.type === "input") {
      const cleaned = dialog.inputValue.trim();
      if (!dialog.allowEmpty && !cleaned) {
        showToast("Input tidak boleh kosong.", "error");
        return;
      }
      dialog.onConfirm(dialog.allowEmpty ? dialog.inputValue : cleaned);
      setDialog(null);
      return;
    }

    dialog.onConfirm();
    setDialog(null);
  }

  return {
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
  };
}
