// Display formatting for amounts, addresses, and times.
import { MIST_PER_SUI } from "../config";

/** MIST (string|bigint) -> human SUI string with thousands separators. */
export function formatSui(mist: string | number | bigint, dp = 2): string {
  const n = typeof mist === "bigint" ? mist : BigInt(mist);
  const sui = Number(n) / MIST_PER_SUI;
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: dp,
    maximumFractionDigits: dp,
  }).format(sui);
}

/** Human SUI number -> MIST bigint. */
export function suiToMist(sui: number): bigint {
  return BigInt(Math.round(sui * MIST_PER_SUI));
}

/** 0x1234…abcd */
export function truncateAddress(addr: string, lead = 6, tail = 4): string {
  if (!addr) return "";
  if (addr.length <= lead + tail) return addr;
  return `${addr.slice(0, lead)}…${addr.slice(-tail)}`;
}

/** Relative time like "2m ago", "1h ago", "Yesterday", or a short date. */
export function relativeTime(ms: string | number | null): string {
  if (!ms) return "";
  const t = typeof ms === "string" ? Number(ms) : ms;
  if (!t) return "";
  const diff = Date.now() - t;
  const s = Math.floor(diff / 1000);
  if (s < 60) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d === 1) return "Yesterday";
  if (d < 7) return `${d}d ago`;
  return new Date(t).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

/** Absolute, full timestamp for tooltips. */
export function absoluteTime(ms: string | number | null): string {
  if (!ms) return "";
  const t = typeof ms === "string" ? Number(ms) : ms;
  return new Date(t).toLocaleString();
}

/** A valid Sui address: 0x + 1..64 hex chars. */
export function isSuiAddress(addr: string): boolean {
  return /^0x[0-9a-fA-F]{1,64}$/.test(addr.trim());
}
