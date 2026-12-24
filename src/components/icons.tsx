import type { TrustIcon } from "@/lib/settings";
import type { SVGProps } from "react";

/** Outline device drawings used until real product photos are uploaded (64×64 grid). */
export const DEVICE_PATHS: Record<string, string> = {
  phone: "M22 6h20a4 4 0 0 1 4 4v44a4 4 0 0 1-4 4H22a4 4 0 0 1-4-4V10a4 4 0 0 1 4-4zM29 52h6",
  tablet: "M12 10h40a4 4 0 0 1 4 4v36a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4V14a4 4 0 0 1 4-4zM29 49h6",
  watch:
    "M25 6h14l2 11H23zM23 47h18l-2 11H25zM21 17h22a5 5 0 0 1 5 5v20a5 5 0 0 1-5 5H21a5 5 0 0 1-5-5V22a5 5 0 0 1 5-5zM32 26v6l4 3",
  audio:
    "M20 12a8 8 0 0 1 8 8v4a8 8 0 0 1-8 8 8 8 0 0 1-8-8v-4a8 8 0 0 1 8-8zM23 31v16a3 3 0 0 1-6 0V31M44 12a8 8 0 0 0-8 8v4a8 8 0 0 0 8 8 8 8 0 0 0 8-8v-4a8 8 0 0 0-8-8zM41 31v16a3 3 0 0 0 6 0V31",
  gaming: "M20 20h24c7 0 12 6 12 14v8c0 5-4 8-8 6l-8-6H24l-8 6c-4 2-8-1-8-6v-8c0-8 5-14 12-14zM20 28v8M16 32h8M42 30h1M46 34h1",
  accessory: "M24 8h16v12H24zM28 20v8M36 20v8M22 28h20v8a10 10 0 0 1-20 0zM32 46v10",
  headphones: "M14 40v-8a18 18 0 0 1 36 0v8M10 40h8v16h-4a4 4 0 0 1-4-4zM54 40h-8v16h4a4 4 0 0 0 4-4z",
  speaker: "M18 6h28a4 4 0 0 1 4 4v44a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4V10a4 4 0 0 1 4-4zM22 38a10 10 0 1 0 20 0a10 10 0 1 0-20 0zM32 15v1",
  preowned: "M22 6h20a4 4 0 0 1 4 4v44a4 4 0 0 1-4 4H22a4 4 0 0 1-4-4V10a4 4 0 0 1 4-4zM38 30a6 6 0 1 0-1.5 5M38 25v5h-5",
  camping: "M32 8L8 54h48zM32 8v46M24 54l8-16 8 16M4 54h56",
};

export const DEVICE_KINDS = Object.keys(DEVICE_PATHS);

export function DeviceArt({ kind, className, strokeWidth = 1.6 }: { kind: string; className?: string; strokeWidth?: number }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d={DEVICE_PATHS[kind] ?? DEVICE_PATHS.accessory} />
    </svg>
  );
}

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function base({ size = 20, ...rest }: IconProps) {
  return {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
    ...rest,
  };
}

export const SearchIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <circle cx="11" cy="11" r="7" />
    <path d="M20 20l-3.5-3.5" />
  </svg>
);
export const PinIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" />
    <circle cx="12" cy="9.5" r="2.5" />
  </svg>
);
export const BagIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M5 7h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8z" />
    <path d="M9 7V6a3 3 0 0 1 6 0v1" />
  </svg>
);
export const WhatsAppIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M4 20l1.3-3.9A8 8 0 1 1 8 19z" />
    <path d="M9 9.5c.3 2.2 2.3 4.2 4.5 4.5l1-1.2 2 1-.4 1.5c-3.6.2-7.3-3.5-7.1-7.1L10.5 8l1 2z" />
  </svg>
);
export const PhoneIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />
  </svg>
);
export const ChevronIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M9 6l6 6-6 6" />
  </svg>
);

/** Icons staff can choose for trust strip items (Admin → Store settings). */
export const TRUST_ICONS: Record<TrustIcon, string> = {
  delivery: "M3 7h11v9H3zM14 10h4l3 3v3h-7zM7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
  card: "M3 6h18v12H3zM3 10h18M7 15h4",
  cash: "M4 7h16v10H4zM12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM7 10v.01M17 14v.01",
  support: "M4 12a8 8 0 0 1 16 0v4a2 2 0 0 1-2 2h-1v-6h3M4 12v4a2 2 0 0 0 2 2h1v-6H4",
  shield: "M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6zM8.5 12l2.5 2.5 4.5-5",
  store: "M4 9l1.5-5h13L20 9M4 9h16v11H4zM4 9a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0A2.7 2.7 0 0 0 20 9M10 20v-5h4v5",
};

export const TRUST_ICON_LABELS: Record<TrustIcon, string> = {
  delivery: "Delivery van",
  card: "Card / instalments",
  cash: "Cash",
  support: "Support headset",
  shield: "Warranty shield",
  store: "Store",
};

export const SERVICE_ICONS = [
  "M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z",
  "M4 9h13l-3-3M20 15H7l3 3",
  "M12 3v12M7 10l5 5 5-5M5 21h14",
  "M12 3l2.5 5 5.5.8-4 3.9.9 5.5L12 15.6 7.1 18.2l.9-5.5-4-3.9 5.5-.8z",
  "M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6zM9 12l2 2 4-4",
];

export const PathIcon = ({ d, ...p }: IconProps & { d: string }) => (
  <svg {...base(p)}>
    <path d={d} />
  </svg>
);
