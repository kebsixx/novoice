export default function AppDialog({
  dialog,
  isDark,
  onClose,
  onConfirm,
  onInputChange,
  onTouchStart,
  onTouchMove,
  onTouchEnd,
  isDragging,
  dragY,
}) {
  if (!dialog) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-60">
      <button
        type="button"
        aria-label="Tutup dialog"
        onClick={onClose}
        className="novoice-dialog-overlay absolute inset-0 bg-black/50"
        style={{
          opacity:
            isDragging && dragY > 0
              ? Math.max(0.2, 1 - dragY / 240)
              : undefined,
        }}
      />

      <div className="absolute inset-x-0 bottom-0 p-2.5 sm:inset-0 sm:grid sm:place-items-center sm:p-4">
        <div
          role="dialog"
          aria-modal="true"
          className={[
            "novoice-dialog-sheet w-full rounded-t-3xl border p-4 shadow-2xl sm:max-w-md sm:rounded-2xl",
            isDark
              ? "border-slate-700 bg-slate-900 text-slate-100"
              : "border-slate-200 bg-white text-slate-800",
          ].join(" ")}
          style={{
            transform:
              isDragging && dragY > 0 ? `translateY(${dragY}px)` : undefined,
            transition: isDragging ? "none" : undefined,
          }}>
          <div
            className="mb-2 touch-none sm:touch-auto"
            onTouchStart={onTouchStart}
            onTouchMove={onTouchMove}
            onTouchEnd={onTouchEnd}
            onTouchCancel={onTouchEnd}>
            <div className="mb-3 flex justify-center sm:hidden">
              <span
                className={[
                  "h-1.5 w-12 rounded-full",
                  isDark ? "bg-slate-700" : "bg-slate-300",
                ].join(" ")}
              />
            </div>
            <h3 className="text-base font-semibold">{dialog.title}</h3>
            <p
              className={
                isDark
                  ? "mt-1 text-sm text-slate-400"
                  : "mt-1 text-sm text-slate-600"
              }>
              {dialog.message}
            </p>
          </div>

          {dialog.type === "input" ? (
            <input
              type={dialog.inputType || "text"}
              value={dialog.inputValue}
              placeholder={dialog.placeholder}
              onChange={(event) => onInputChange(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  onConfirm();
                }
              }}
              className={[
                "mt-3 w-full rounded-xl border px-3 py-2 text-sm outline-none focus:ring-2",
                isDark
                  ? "border-slate-600 bg-slate-800 text-slate-100 placeholder:text-slate-400 ring-indigo-300/70"
                  : "border-slate-300 bg-white text-slate-800 placeholder:text-slate-400 ring-indigo-200",
              ].join(" ")}
            />
          ) : null}

          <div className="mt-4 flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className={[
                "inline-flex w-full items-center justify-center rounded-xl border px-3 py-2 text-sm font-medium transition",
                isDark
                  ? "border-slate-600 bg-slate-800 text-slate-200 hover:bg-slate-700"
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100",
              ].join(" ")}>
              {dialog.cancelText || "Batal"}
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className={[
                "inline-flex w-full items-center justify-center rounded-xl px-3 py-2 text-sm font-medium text-white transition",
                dialog.destructive
                  ? "bg-rose-600 hover:bg-rose-700"
                  : "bg-indigo-600 hover:bg-indigo-700",
              ].join(" ")}>
              {dialog.confirmText || "OK"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
