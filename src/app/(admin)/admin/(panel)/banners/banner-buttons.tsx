"use client";

import { useEffect, useRef, useState } from "react";
import { Card, Field, Grid, inputCls } from "@/components/admin/ui";
import type { LinkTarget } from "@/lib/admin-data";

type Values = { ctaEn: string; ctaAr: string; link: string; cta2En: string; cta2Ar: string; link2: string };

/**
 * The "Buttons" card of the banner form.
 * - Main button (gold) and an optional second button (outline, hero slides only).
 * - Empty button text = no button, so "main button only" or "no buttons" are both just a matter of leaving fields empty.
 * - A live preview shows exactly which buttons the slide will have.
 */
export function BannerButtons({ initial, initialSlot, targets }: { initial: Values; initialSlot: string; targets: LinkTarget[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [slot, setSlot] = useState(initialSlot);
  const [v, setV] = useState(initial);
  const [second, setSecond] = useState(Boolean(initial.cta2En));
  const set = (k: keyof Values) => (e: React.ChangeEvent<HTMLInputElement>) => setV((p) => ({ ...p, [k]: e.target.value }));

  // Follow the "Where it shows" select elsewhere in the same form.
  useEffect(() => {
    const select = ref.current?.closest("form")?.querySelector<HTMLSelectElement>('select[name="slot"]');
    if (!select) return;
    const sync = () => setSlot(select.value);
    select.addEventListener("change", sync);
    return () => select.removeEventListener("change", sync);
  }, []);

  const hero = slot === "hero";
  const showSecond = hero && second;
  // Mirrors saveBanner: if only the second button is filled in, it becomes the main one.
  let mainText = v.ctaEn.trim();
  let secondText = showSecond ? v.cta2En.trim() : "";
  if (!mainText && secondText) [mainText, secondText] = [secondText, ""];

  if (slot === "announcement") {
    return (
      <div ref={ref}>
        <Card title="Buttons">
          <p className="text-sm text-muted">The announcement bar shows the headline only, without buttons.</p>
        </Card>
      </div>
    );
  }

  return (
    <div ref={ref}>
      <Card title="Buttons">
        <div className="flex flex-col gap-4">
          <Preview main={mainText} second={secondText} />

          <fieldset className="flex flex-col gap-3">
            <legend className="mb-2 flex items-center gap-2 text-sm font-bold">
              <span className="inline-block h-3 w-3 rounded-full bg-accent" aria-hidden /> Main button
            </legend>
            <Grid>
              <Field label="Text (EN)" hint="Leave empty for no button.">
                <input name="ctaEn" value={v.ctaEn} onChange={set("ctaEn")} placeholder="Shop now" className={inputCls} />
              </Field>
              <Field label="Text (AR)" hint="Optional. Uses the English text if empty.">
                <input name="ctaAr" dir="rtl" value={v.ctaAr} onChange={set("ctaAr")} placeholder="تسوّق الآن" className={inputCls} />
              </Field>
            </Grid>
            <LinkField name="link" value={v.link} onChange={set("link")} targets={targets} label={hero ? "Goes to" : "Goes to (the whole card links here)"} />
          </fieldset>

          {hero ? (
            <div className="border-t border-line pt-4">
              <label className="flex items-center gap-2.5 text-sm font-bold">
                <input type="checkbox" checked={second} onChange={(e) => setSecond(e.target.checked)} />
                Add a second button
              </label>
              <p className="mt-1 ms-6 text-xs text-muted">An outline button next to the main one, e.g. “Trade in &amp; save”. Turn off for a main button only.</p>
              {second && (
                <fieldset className="mt-3 flex flex-col gap-3">
                  <legend className="sr-only">Second button</legend>
                  <Grid>
                    <Field label="Text (EN)">
                      <input name="cta2En" value={v.cta2En} onChange={set("cta2En")} placeholder="Trade in & save" className={inputCls} />
                    </Field>
                    <Field label="Text (AR)" hint="Optional. Uses the English text if empty.">
                      <input name="cta2Ar" dir="rtl" value={v.cta2Ar} onChange={set("cta2Ar")} placeholder="استبدل ووفّر" className={inputCls} />
                    </Field>
                  </Grid>
                  <LinkField name="link2" value={v.link2} onChange={set("link2")} targets={targets} label="Goes to" />
                </fieldset>
              )}
            </div>
          ) : (
            <p className="border-t border-line pt-4 text-xs text-muted">Side cards have one button. A second button is available on hero slides.</p>
          )}
        </div>
      </Card>
    </div>
  );
}

function LinkField({
  name,
  value,
  onChange,
  targets,
  label,
}: {
  name: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  targets: LinkTarget[];
  label: string;
}) {
  const listId = `${name}-targets`;
  const clean = value.trim();
  const match = targets.find((t) => t.value === clean);
  const hint = !clean
    ? "Pick a page from the list, or type one like /p/iphone-18-pro. You can also paste a full roush.ae link."
    : match
      ? `✓ ${match.label}`
      : /^https?:\/\//i.test(clean) && !/roush\.ae|localhost/i.test(clean)
        ? "Opens another website in a new tab."
        : "A page on the store. Check it opens before you save.";
  return (
    <>
      <Field label={label} hint={hint}>
        <input name={name} value={value} onChange={onChange} list={listId} placeholder="Start typing: watches, apple, iphone…" autoComplete="off" className={inputCls} />
      </Field>
      <datalist id={listId}>
        {targets.map((t) => (
          <option key={t.value} value={t.value}>
            {t.label}
          </option>
        ))}
      </datalist>
    </>
  );
}

/** A small copy of the hero's button row, so staff see the result before saving. */
function Preview({ main, second }: { main: string; second: string }) {
  return (
    <div className="rounded-2xl bg-ink px-4 py-4 text-white" aria-label="Button preview">
      <div className="mb-2.5 text-[11px] font-bold tracking-[0.12em] text-[#9a9a94]">PREVIEW (ENGLISH)</div>
      {main || second ? (
        <div className="flex flex-wrap gap-2">
          {main && <span className="inline-flex h-10 items-center rounded-xl bg-accent px-4 text-sm font-bold text-ink">{main}</span>}
          {second && <span className="inline-flex h-10 items-center rounded-xl border-[1.5px] border-[#6b6b66] px-3.5 text-sm font-semibold">{second}</span>}
        </div>
      ) : (
        <div className="text-sm text-[#cfcfc9]">No buttons. The slide shows its text and image only.</div>
      )}
    </div>
  );
}
