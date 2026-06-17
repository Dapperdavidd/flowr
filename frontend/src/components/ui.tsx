// Primitive UI components shared across pages.
import { useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { Icon } from "./Icon";

type Variant = "primary" | "secondary" | "ghost" | "danger";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-primary text-on-primary hover:opacity-90",
  secondary:
    "bg-transparent border border-outline-variant text-on-surface hover:border-outline hover:bg-surface-container-low",
  ghost: "bg-transparent text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low",
  danger: "bg-danger text-on-error hover:opacity-90",
};

export function Button({
  variant = "primary",
  icon,
  loading,
  children,
  className = "",
  disabled,
  ...rest
}: {
  variant?: Variant;
  icon?: string;
  loading?: boolean;
  children?: ReactNode;
} & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-sm font-label rounded-lg px-md h-11 transition-all ease-flow active:scale-[.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-50 disabled:pointer-events-none ${VARIANTS[variant]} ${className}`}
      disabled={disabled || loading}
      {...rest}
    >
      {loading ? (
        <Icon name="progress_activity" className="animate-spin text-[18px]" />
      ) : icon ? (
        <Icon name={icon} className="text-[18px]" />
      ) : null}
      {children}
    </button>
  );
}

export function Card({ className = "", children }: { className?: string; children: ReactNode }) {
  return (
    <div className={`bg-[#10141B] border border-outline-variant rounded-lg ${className}`}>{children}</div>
  );
}

export function CardHeader({
  title,
  action,
}: {
  title: string;
  action?: ReactNode;
}) {
  return (
    <div className="p-lg flex justify-between items-center border-b border-outline-variant/30">
      <h2 className="font-h2 text-h2 text-on-surface">{title}</h2>
      {action}
    </div>
  );
}

export function Badge({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={`inline-flex items-center px-sm py-1 rounded text-[10px] font-bold uppercase tracking-tighter ${className}`}
    >
      {children}
    </span>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`bg-surface-container-high/60 rounded animate-pulse ${className}`} />;
}

export function EmptyState({
  icon,
  title,
  subtitle,
  action,
}: {
  icon: string;
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-start gap-sm py-xl px-lg">
      <Icon name={icon} className="text-outline text-[28px]" />
      <h3 className="font-h2 text-on-surface">{title}</h3>
      {subtitle && <p className="font-body text-on-surface-variant max-w-md">{subtitle}</p>}
      {action && <div className="mt-sm">{action}</div>}
    </div>
  );
}

export function CopyButton({
  value,
  label,
  className = "",
}: {
  value: string;
  label?: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className={`inline-flex items-center gap-1 hover:text-primary transition-colors ${className}`}
      title="Copy"
      aria-label="Copy to clipboard"
      onClick={() => {
        navigator.clipboard.writeText(value);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
    >
      <Icon name={copied ? "check" : "content_copy"} className={`text-[16px] ${copied ? "text-success" : ""}`} />
      {label && <span className="font-label">{copied ? "Copied" : label}</span>}
    </button>
  );
}
