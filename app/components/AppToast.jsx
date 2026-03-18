import { Check, CircleAlert, Info } from "lucide-react";

export default function AppToast({ toast, isDark }) {
  if (!toast) {
    return null;
  }

  return (
    <div
      className={[
        "pointer-events-none fixed right-3 bottom-24 left-3 z-50 mx-auto max-w-sm rounded-xl border px-3 py-2.5 text-sm shadow-lg backdrop-blur sm:right-6 sm:bottom-6 sm:left-auto sm:px-4 sm:py-3",
        toast.type === "success"
          ? isDark
            ? "border-emerald-700 bg-emerald-900/80 text-emerald-100"
            : "border-emerald-200 bg-emerald-50 text-emerald-800"
          : toast.type === "error"
            ? isDark
              ? "border-rose-700 bg-rose-900/80 text-rose-100"
              : "border-rose-200 bg-rose-50 text-rose-800"
            : isDark
              ? "border-slate-600 bg-slate-800/95 text-slate-100"
              : "border-slate-200 bg-white text-slate-700",
      ].join(" ")}>
      <span className="inline-flex items-center gap-2">
        {toast.type === "success" ? (
          <Check className="h-4 w-4" />
        ) : toast.type === "error" ? (
          <CircleAlert className="h-4 w-4" />
        ) : (
          <Info className="h-4 w-4" />
        )}
        {toast.message}
      </span>
    </div>
  );
}
