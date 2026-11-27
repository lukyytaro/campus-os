"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type FocusEvent,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { createPortal } from "react-dom";
import { Icon } from "./icons";

/* ------------------------------------------------------------------ */
/* Tombol                                                              */
/* ------------------------------------------------------------------ */

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "outline";
type ButtonSize = "sm" | "md" | "lg";

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "bg-blue-600 text-white hover:bg-blue-700 active:bg-blue-800 shadow-md shadow-blue-600/25",
  // Konsep: .btn-tonal = secondary-container.
  secondary:
    "bg-blue-100 text-blue-800 hover:bg-blue-200 active:bg-blue-300/60 dark:bg-blue-500/15 dark:text-blue-300 dark:hover:bg-blue-500/25 dark:active:bg-blue-500/30",
  outline:
    "border border-zinc-300 bg-white text-zinc-900 hover:bg-zinc-50 active:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800",
  // Konsep: .btn-text = warna primary, tanpa latar.
  ghost:
    "text-blue-700 hover:bg-blue-50 active:bg-blue-100 dark:text-blue-300 dark:hover:bg-blue-500/10 dark:active:bg-blue-500/15",
  danger:
    "bg-red-600 text-white hover:bg-red-700 active:bg-red-800 shadow-md shadow-red-600/25",
};

const BUTTON_SIZES: Record<ButtonSize, string> = {
  sm: "h-10 px-4 text-sm",
  // Konsep: .btn min-height 42px.
  md: "h-[42px] px-5 text-sm",
  lg: "h-12 px-6 text-base",
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  className = "",
  disabled,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type="button"
      disabled={disabled || loading}
      className={`pressable ripple inline-flex items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:pointer-events-none disabled:opacity-50 ${BUTTON_VARIANTS[variant]} ${BUTTON_SIZES[size]} ${className}`}
      {...props}
    >
      {loading && (
        <span
          className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
          aria-hidden="true"
        />
      )}
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Field: label + kontrol + pesan error                                */
/* ------------------------------------------------------------------ */

export function Field({
  label,
  htmlFor,
  error,
  hint,
  children,
  required = false,
}: {
  label: string;
  htmlFor?: string;
  error?: string;
  hint?: string;
  children: ReactNode;
  required?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <label
        htmlFor={htmlFor}
        className="ml-1 block text-[13px] font-bold tracking-[0.02em] text-zinc-500 dark:text-zinc-400"
      >
        {label}
        {required && <span className="ml-0.5 text-red-600">*</span>}
      </label>
      {children}
      {error ? (
        <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
      ) : hint ? (
        <p className="text-sm text-zinc-500 dark:text-zinc-400">{hint}</p>
      ) : null}
    </div>
  );
}

/* Konsep: field Material — tinggi 54px, radius 16px/16px/6px/6px,
   latar surface-container, tanpa border, garis bawah 2px
   outline-variant; fokus: garis bawah primary 2.5px. */
const CONTROL_CLASS =
  "w-full min-h-[54px] rounded-[16px_16px_6px_6px] border-0 bg-zinc-200 px-4 text-[15px] text-zinc-900 placeholder:text-zinc-400 shadow-[inset_0_-2px_0_#cbd3dc] transition-shadow duration-200 focus:shadow-[inset_0_-2.5px_0_#1e66b8] focus:outline-none dark:bg-zinc-800 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:shadow-[inset_0_-2px_0_#2b3747] dark:focus:shadow-[inset_0_-2.5px_0_#7fb0e8]";

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  const { className = "", ...rest } = props;
  return <input {...rest} className={`py-3 ${CONTROL_CLASS} ${className}`} />;
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  const { className = "", children, ...rest } = props;
  return (
    <select {...rest} className={`appearance-none py-3 pr-8 ${CONTROL_CLASS} ${className}`}>
      {children}
    </select>
  );
}

export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const { className = "", ...rest } = props;
  return (
    <textarea
      {...rest}
      className={`min-h-[110px] py-3 leading-relaxed ${CONTROL_CLASS} ${className}`}
    />
  );
}

/* ------------------------------------------------------------------ */
/* Badge                                                               */
/* ------------------------------------------------------------------ */

type BadgeTone = "blue" | "green" | "amber" | "red" | "zinc" | "violet";

/* Konsep: .chip — tinggi 32px, radius 999px, semibold, warna container. */
const BADGE_TONES: Record<BadgeTone, string> = {
  blue: "bg-blue-50 text-blue-800 dark:bg-blue-500/20 dark:text-blue-300",
  green:
    "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300",
  amber:
    "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300",
  red: "bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-300",
  zinc: "bg-zinc-200 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300",
  violet:
    "bg-gold-100 text-gold-700 dark:bg-gold-600/25 dark:text-gold-300",
};

export function Badge({
  tone = "zinc",
  children,
  className = "",
}: {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold ${BADGE_TONES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Modal & dialog konfirmasi                                           */
/* ------------------------------------------------------------------ */

/**
 * Tumpukan modal yang sedang terbuka (m2): dipakai untuk reference-count
 * scroll-lock body dan memastikan hanya modal teratas yang merespons
 * Escape / menjebak fokus Tab. Tanpa ini, menutup modal dalam (mis.
 * "Mata kuliah baru" dari dalam modal form) akan membuka scroll body
 * selagi modal luar masih terbuka, dan satu Escape menutup keduanya.
 */
const modalStack: string[] = [];

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function focusableIn(el: HTMLElement): HTMLElement[] {
  return Array.from(el.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (node) => node.offsetParent !== null || node === document.activeElement,
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  wide?: boolean;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const id = useId();
  const triggerRef = useRef<HTMLElement | null>(null);
  // Stabilkan onClose agar effect hanya bergantung pada `open`.
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return;
    // Simpan elemen pemicu untuk pengembalian fokus saat menutup (m6).
    triggerRef.current = document.activeElement as HTMLElement | null;
    modalStack.push(id);
    document.body.style.overflow = "hidden";

    const onKey = (e: KeyboardEvent) => {
      // Hanya modal teratas yang menangani keyboard.
      if (modalStack[modalStack.length - 1] !== id) return;
      if (e.key === "Escape") {
        e.stopPropagation();
        onCloseRef.current();
        return;
      }
      // Focus trap (m6): Tab tidak boleh keluar dari panel.
      if (e.key === "Tab") {
        const panel = panelRef.current;
        if (!panel) return;
        const focusable = focusableIn(panel);
        if (focusable.length === 0) {
          e.preventDefault();
          panel.focus();
          return;
        }
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        const active = document.activeElement as HTMLElement | null;
        if (e.shiftKey) {
          if (active === first || !panel.contains(active)) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (active === last || !panel.contains(active)) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };
    document.addEventListener("keydown", onKey);

    // Fokus awal: kontrol pertama di dalam panel, atau panel itu sendiri.
    const panel = panelRef.current;
    const firstFocusable = panel ? focusableIn(panel)[0] : undefined;
    (firstFocusable ?? panel)?.focus();

    return () => {
      document.removeEventListener("keydown", onKey);
      const idx = modalStack.indexOf(id);
      if (idx !== -1) modalStack.splice(idx, 1);
      // Pulihkan scroll body hanya bila tidak ada modal lain yang terbuka.
      if (modalStack.length === 0) {
        document.body.style.overflow = "";
      }
      // Kembalikan fokus ke elemen pemicu (m6).
      const trigger = triggerRef.current;
      if (trigger && document.contains(trigger)) {
        trigger.focus();
      }
    };
  }, [open, id]);

  if (!open) return null;

  // Dirender lewat portal ke document.body: Modal dipakai di dalam halaman
  // yang berada di bawah wrapper animasi AppShell — tanpa portal, backdrop
  // `fixed inset-0` akan terperangkap di stacking context wrapper itu
  // (hanya menutupi area konten, tampak seperti blok abu-abu) dan kalah
  // dari header/bottom nav (z-40). Portal menjamin overlay selalu menutupi
  // seluruh viewport dan berada di atas segalanya.
  // Gaya sheet konsep: radius 30px, latar surface-low, handle 34x4.5px,
  // scrim 45%.
  return createPortal(
    <div
      className="animate-fade-in fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 sm:items-center sm:p-6"
      onClick={onClose}
      role="presentation"
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        onFocus={(e: FocusEvent<HTMLDivElement>) => {
          // Bila keyboard terbuka, browser tidak selalu menggeser panel
          // yang bisa di-scroll: pastikan kontrol yang fokus tetap
          // terlihat di dalam panel.
          const target = e.target as HTMLElement;
          if (target && target !== panelRef.current) {
            window.setTimeout(() => {
              target.scrollIntoView({ block: "nearest" });
            }, 120);
          }
        }}
        className={`animate-pop-in max-h-[92dvh] w-full overflow-y-auto rounded-t-[30px] bg-zinc-100 shadow-2xl outline-none sm:rounded-[30px] dark:bg-zinc-900 ${
          wide ? "sm:max-w-2xl" : "sm:max-w-[560px]"
        }`}
      >
        <div
          aria-hidden="true"
          className="mx-auto mt-2.5 mb-1 h-[4.5px] w-[34px] rounded-full bg-zinc-300 dark:bg-zinc-700"
        />
        <div className="sticky top-0 flex items-center justify-between gap-4 border-b border-zinc-200 bg-zinc-100 px-[22px] py-4 dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="text-lg font-bold text-zinc-900 [text-wrap:balance] dark:text-zinc-50">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="pressable flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full text-zinc-500 transition-colors hover:bg-zinc-200 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          >
            <Icon name="x" className="h-5 w-5" />
          </button>
        </div>
        <div className="px-[22px] pt-4 pb-[calc(env(safe-area-inset-bottom,0px)_+_1.5rem)]">{children}</div>
      </div>
    </div>,
    document.body,
  );
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel,
  danger = false,
  loading = false,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel: string;
  danger?: boolean;
  loading?: boolean;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <p className="text-[15px] leading-relaxed text-zinc-600 [text-wrap:pretty] dark:text-zinc-400">
        {message}
      </p>
      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="outline" onClick={onClose} disabled={loading}>
          Batal
        </Button>
        <Button
          variant={danger ? "danger" : "primary"}
          onClick={onConfirm}
          loading={loading}
        >
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Skeleton, empty state, error                                        */
/* ------------------------------------------------------------------ */

export function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-shimmer rounded-2xl ${className}`}
    />
  );
}

export function EmptyState({
  icon,
  title,
  message,
  action,
}: {
  icon: ReactNode;
  title: string;
  message: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      {/* Konsep: ikon empty-state 72px, radius 26px, surface-container. */}
      <div className="animate-rise-in animate-floaty flex h-[72px] w-[72px] items-center justify-center rounded-[26px] bg-zinc-200 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
        {icon}
      </div>
      <h3 className="mt-4 text-[17px] font-semibold text-zinc-900 [text-wrap:balance] dark:text-zinc-50">
        {title}
      </h3>
      <p className="mt-1 max-w-sm text-sm leading-relaxed text-zinc-500 [text-wrap:pretty] dark:text-zinc-400">
        {message}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorBanner({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="animate-rise-in flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 dark:border-red-900/50 dark:bg-red-500/10">
      <Icon
        name="alert"
        className="mt-0.5 h-5 w-5 shrink-0 text-red-600 dark:text-red-400"
      />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-red-800 dark:text-red-200">
          Terjadi kesalahan
        </p>
        <p className="mt-0.5 text-sm text-red-700 [text-wrap:pretty] dark:text-red-300">
          {message}
        </p>
      </div>
      {onRetry && (
        <Button variant="ghost" size="sm" onClick={onRetry} className="shrink-0">
          Coba lagi
        </Button>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Progress bar                                                        */
/* ------------------------------------------------------------------ */

export function ProgressBar({
  value,
  max,
  label,
}: {
  value: number;
  max: number;
  label?: string;
}) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div>
      {label && (
        <div className="mb-1.5 flex items-baseline justify-between gap-2 text-sm">
          <span className="text-zinc-600 dark:text-zinc-400">{label}</span>
          <span className="font-medium text-zinc-900 tabular-nums dark:text-zinc-50">
            {pct}%
          </span>
        </div>
      )}
      <div
        className="h-3 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800"
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        {/* Konsep: bar 12px, isi primary polos (tanpa gradasi). */}
        <div
          className="h-full rounded-full bg-blue-600 transition-[width] duration-700 ease-out dark:bg-blue-400"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Toast — umpan balik singkat setelah aksi                            */
/* ------------------------------------------------------------------ */

interface ToastItem {
  id: number;
  message: string;
  tone: "success" | "error";
}

const ToastContext = createContext<(message: string, tone?: "success" | "error") => void>(
  () => {},
);

export function useToast() {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(1);

  const push = useCallback(
    (message: string, tone: "success" | "error" = "success") => {
      const id = nextId.current++;
      setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4000);
    },
    [],
  );

  return (
    <ToastContext.Provider value={push}>
      {children}
      {/* Snackbar konsep: bawah 104px (HP) / 30px (desktop), radius 16px. */}
      <div className="pointer-events-none fixed inset-x-0 bottom-[104px] z-[60] flex flex-col items-center gap-2 px-4 sm:bottom-[30px]">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            className={`animate-toast-in pointer-events-auto flex max-w-full items-center gap-2 rounded-2xl px-[18px] py-[13px] text-[15px] font-medium shadow-xl ${
              toast.tone === "success"
                ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                : "bg-red-600 text-white"
            }`}
          >
            <Icon
              name={toast.tone === "success" ? "check" : "alert"}
              className="h-4 w-4 shrink-0"
            />
            <span className="break-words">{toast.message}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
