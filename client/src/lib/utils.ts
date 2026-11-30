import { type ClassValue, clsx } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

const customTwMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [
        "text-ui-hero",
        "text-ui-section-title",
        "text-ui-card-title",
        "text-ui-lead",
        "text-ui-body",
        "text-ui-small",
      ],
    },
  },
});

/**
 * Merges Tailwind classes safely, resolving conflicts using extended tailwind-merge
 * and conditionally applying classes using clsx.
 */
export function cn(...inputs: ClassValue[]) {
  return customTwMerge(clsx(inputs));
}

/**
 * Returns the sanitized WhatsApp number digits from NEXT_PUBLIC_WHATSAPP_NUMBER
 * (without symbols, e.g. "61466117512").
 */
export function getWhatsAppNumber(): string {
  const raw = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "61466117512";
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("0") && digits.length === 10) {
    return `61${digits.slice(1)}`;
  }
  return digits || "61466117512";
}

/**
 * Builds a wa.me URL using NEXT_PUBLIC_WHATSAPP_NUMBER.
 */
export function getWhatsAppUrl(message?: string): string {
  const number = getWhatsAppNumber();
  if (!message) return `https://wa.me/${number}`;
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}
