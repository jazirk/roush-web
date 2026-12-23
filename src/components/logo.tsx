import Image from "next/image";

/** Size of the logo artwork in public/brand (keeps the aspect ratio). */
const W = 1200;
const H = 345;

/**
 * The Roush Mobile Phones logo.
 * - tone="dark": black logo, for white or light backgrounds.
 * - tone="light": white logo, for black backgrounds (footer, admin sidebar).
 * To change the logo, replace the two files in public/brand (same names).
 */
export function Logo({ tone = "dark", height = 40, priority = false, className = "" }: { tone?: "dark" | "light"; height?: number; priority?: boolean; className?: string }) {
  return (
    <Image
      src={tone === "light" ? "/brand/roush-logo-white.png" : "/brand/roush-logo.png"}
      alt="Roush Mobile Phones"
      width={Math.round((W / H) * height)}
      height={height}
      priority={priority}
      // Next.js serves a copy sized for the screen (1x/2x/3x) from the 1200 px original.
      quality={90}
      className={`block h-auto ${className}`}
      style={{ height, width: "auto" }}
    />
  );
}
