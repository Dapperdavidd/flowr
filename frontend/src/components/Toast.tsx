// Lightweight toast system for transaction lifecycle + feedback.
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";

type ToastKind = "info" | "success" | "error";
type Toast = { id: number; kind: ToastKind; message: string; link?: { label: string; href: string } };

type ToastCtx = {
  push: (t: Omit<Toast, "id">) => number;
  update: (id: number, t: Partial<Omit<Toast, "id">>) => void;
  dismiss: (id: number) => void;
};

const Ctx = createContext<ToastCtx | null>(null);

export function useToast(): ToastCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useToast must be used within <ToastProvider>");
  return ctx;
}

const ICON: Record<ToastKind, string> = {
  info: "progress_activity",
  success: "check_circle",
  error: "error",
};
const COLOR: Record<ToastKind, string> = {
  info: "text-on-surface-variant",
  success: "text-success",
  error: "text-danger",
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const seq = useRef(1);

  const dismiss = useCallback((id: number) => {
    setToasts((ts) => ts.filter((t) => t.id !== id));
  }, []);

  const push = useCallback(
    (t: Omit<Toast, "id">) => {
      const id = seq.current++;
      setToasts((ts) => [...ts, { ...t, id }]);
      if (t.kind !== "error") setTimeout(() => dismiss(id), 5000);
      return id;
    },
    [dismiss],
  );

  const update = useCallback(
    (id: number, patch: Partial<Omit<Toast, "id">>) => {
      setToasts((ts) => ts.map((t) => (t.id === id ? { ...t, ...patch } : t)));
      if (patch.kind && patch.kind !== "error") setTimeout(() => dismiss(id), 5000);
    },
    [dismiss],
  );

  return (
    <Ctx.Provider value={{ push, update, dismiss }}>
      {children}
      <div className="fixed z-[100] flex flex-col gap-sm top-4 left-4 right-4 md:left-auto md:right-6 md:top-auto md:bottom-6 md:w-[360px]">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="flex items-start gap-sm bg-surface-container-high border border-outline-variant rounded-xl px-md py-sm shadow-lg ease-flow"
            role="status"
          >
            <span
              className={`material-symbols-outlined text-[18px] mt-[1px] ${COLOR[t.kind]} ${
                t.kind === "info" ? "animate-spin" : ""
              }`}
            >
              {ICON[t.kind]}
            </span>
            <div className="flex-1 min-w-0">
              <p className="font-body text-on-surface text-[14px] leading-snug">{t.message}</p>
              {t.link && (
                <a
                  className="font-label text-primary hover:underline inline-flex items-center gap-1 mt-1"
                  href={t.link.href}
                  target="_blank"
                  rel="noreferrer"
                >
                  {t.link.label}
                  <span className="material-symbols-outlined text-[14px]">open_in_new</span>
                </a>
              )}
            </div>
            <button
              className="text-outline hover:text-on-surface transition-colors"
              onClick={() => dismiss(t.id)}
              aria-label="Dismiss"
            >
              <span className="material-symbols-outlined text-[16px]">close</span>
            </button>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
