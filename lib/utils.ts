import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function generateId(prefix = "id"): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}

export function getInitials(name: string): string {
  const cleaned = name
    .replace(/&/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (cleaned.length === 0) return "?";
  if (cleaned.length === 1) return cleaned[0].slice(0, 2).toUpperCase();
  return (cleaned[0][0] + cleaned[cleaned.length - 1][0]).toUpperCase();
}

/**
 * Returns a compact display name for tight spaces (like calendar cells).
 * Preserves both names when "&" is used (e.g. "Elena Smith & Marcus Lee" -> "Elena & Marcus").
 */
export function formatShortContactName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return "";
  if (trimmed.includes("&")) {
    const sides = trimmed
      .split("&")
      .map((s) => s.trim().split(/\s+/)[0])
      .filter(Boolean);
    if (sides.length >= 2) {
      return `${sides[0]} & ${sides[1]}`;
    }
  }
  return trimmed.split(/\s+/)[0];
}
