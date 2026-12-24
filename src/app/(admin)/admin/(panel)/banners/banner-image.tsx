"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

/**
 * A banner image picker that shows what the slide uses now, and a preview of a newly chosen file
 * before it's saved. Without a new file, saving keeps the current image.
 */
export function BannerImageField({
  name,
  label,
  hint,
  current,
  fallback,
  aspect,
}: {
  name: string;
  label: string;
  hint: string;
  current: string | null;
  /** Shown (dimmed) when there's no image of its own, e.g. phones use the desktop image. */
  fallback?: { src: string | null; note: string };
  aspect: "16/9" | "4/5";
}) {
  const [picked, setPicked] = useState<string | null>(null);
  useEffect(() => () => void (picked && URL.revokeObjectURL(picked)), [picked]);

  const shown = picked ?? current ?? fallback?.src ?? null;
  const status = picked ? "New image — click Save banner to use it" : current ? "Current image" : fallback?.src ? fallback.note : "No image yet";
  const id = `banner-${name}`;

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <label htmlFor={id} className="text-[15px] font-bold">
        {label}
      </label>
      <div
        className={`relative w-full overflow-hidden rounded-xl border border-line bg-ink ${aspect === "16/9" ? "aspect-video" : "mx-0 aspect-[4/5] max-w-[220px]"}`}
      >
        {shown ? (
          // A blob: preview can't go through the image optimiser.
          <Image src={shown} alt="" fill sizes="(max-width: 900px) 100vw, 420px" unoptimized={!!picked} className={`object-cover ${!picked && !current ? "opacity-50" : ""}`} />
        ) : (
          <span className="absolute inset-0 flex items-center justify-center text-sm text-[#a3a39c]">No image</span>
        )}
      </div>
      <span className={`text-[13px] font-semibold ${picked ? "text-wa" : "text-muted"}`}>{status}</span>
      <input
        id={id}
        type="file"
        name={name}
        accept="image/jpeg,image/png,image/webp,image/avif"
        className="text-sm"
        onChange={(e) => {
          const f = e.target.files?.[0];
          setPicked(f ? URL.createObjectURL(f) : null);
        }}
      />
      <span className="text-[13px] text-muted">{hint}</span>
    </div>
  );
}
