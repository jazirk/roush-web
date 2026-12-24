import Link from "next/link";
import type { Banner } from "@/db/schema";
import { ActionForm, SubmitButton } from "@/components/admin/forms";
import { Card, Field, Grid, inputCls } from "@/components/admin/ui";
import type { LinkTarget } from "@/lib/admin-data";
import { saveBanner } from "../../actions";
import { BannerButtons } from "./banner-buttons";
import { BannerImageField } from "./banner-image";

/** Shows a stored time as UAE local time (UTC+4) for the datetime input. */
const toLocal = (d: Date | null) => (d ? new Date(d.getTime() + 4 * 3600_000).toISOString().slice(0, 16) : "");

export function BannerForm({ banner, targets }: { banner?: Banner; targets: LinkTarget[] }) {
  const b = banner;
  return (
    <ActionForm action={saveBanner} className="flex flex-wrap items-start gap-4.5">
      {b && <input type="hidden" name="id" value={b.id} />}
      <div className="flex min-w-0 flex-[2_1_520px] flex-col gap-4">
        <Card title="Placement">
          <Grid>
            <Field label="Where it shows">
              <select name="slot" defaultValue={b?.slot ?? "hero"} className={inputCls}>
                <option value="hero">Hero slider</option>
                <option value="side">Side card</option>
                <option value="announcement">Announcement bar</option>
              </select>
            </Field>
            <Field label="Colour">
              <select name="theme" defaultValue={b?.theme ?? "dark"} className={inputCls}>
                <option value="dark">Dark</option>
                <option value="light">Light</option>
                <option value="accent">Black & gold</option>
              </select>
            </Field>
          </Grid>
        </Card>
        <Card title="Text">
          <div className="flex flex-col gap-3">
            <Grid>
              <Field label="Small label (EN)">
                <input name="eyebrowEn" defaultValue={b?.eyebrowEn} placeholder="NEW ARRIVAL" className={inputCls} />
              </Field>
              <Field label="Small label (AR)">
                <input name="eyebrowAr" dir="rtl" defaultValue={b?.eyebrowAr} placeholder="وصل حديثاً" className={inputCls} />
              </Field>
            </Grid>
            <Grid>
              <Field label="Headline (EN)">
                <input name="titleEn" required defaultValue={b?.titleEn} className={inputCls} />
              </Field>
              <Field label="Headline (AR)">
                <input name="titleAr" dir="rtl" defaultValue={b?.titleAr} className={inputCls} />
              </Field>
            </Grid>
            <Grid>
              <Field label="Subtitle (EN)">
                <textarea name="subtitleEn" rows={2} defaultValue={b?.subtitleEn} className={`${inputCls} h-auto py-2.5`} />
              </Field>
              <Field label="Subtitle (AR)">
                <textarea name="subtitleAr" dir="rtl" rows={2} defaultValue={b?.subtitleAr} className={`${inputCls} h-auto py-2.5`} />
              </Field>
            </Grid>
          </div>
        </Card>
        <BannerButtons
          initialSlot={b?.slot ?? "hero"}
          targets={targets}
          initial={{
            ctaEn: b?.ctaEn ?? "",
            ctaAr: b?.ctaAr ?? "",
            link: b?.link ?? "",
            // New hero slides start with a main button only.
            cta2En: b?.cta2En ?? "",
            cta2Ar: b?.cta2Ar ?? "",
            link2: b?.link2 ?? "",
          }}
        />
        <Card title="Images">
          <div className="flex flex-col gap-3">
            <Grid>
              <BannerImageField
                name="imageDesktop"
                label="Desktop image"
                hint="16:9, at least 2400×1350. Keep the left side clear for text."
                current={b?.imageDesktop ?? null}
                aspect="16/9"
              />
              <BannerImageField
                name="imageMobile"
                label="Phone image"
                hint="4:5, at least 1600×2000. Keep the top clear for text."
                current={b?.imageMobile ?? null}
                fallback={{ src: b?.imageDesktop ?? null, note: "No phone image — phones show the desktop image" }}
                aspect="4/5"
              />
            </Grid>
            {(b?.imageDesktop || b?.imageMobile) && (
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="removeImages" /> Remove the current images
              </label>
            )}
          </div>
        </Card>
      </div>
      <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-4">
        <Card title="Schedule">
          <div className="flex flex-col gap-3">
            <label className="flex items-center gap-2.5 text-sm">
              <input type="checkbox" name="active" defaultChecked={b?.active ?? true} /> Live on the homepage
            </label>
            <Field label="Starts (optional, UAE time)">
              <input type="datetime-local" name="startsAt" defaultValue={toLocal(b?.startsAt ?? null)} className={inputCls} />
            </Field>
            <Field label="Ends (optional, UAE time)">
              <input type="datetime-local" name="endsAt" defaultValue={toLocal(b?.endsAt ?? null)} className={inputCls} />
            </Field>
          </div>
        </Card>
        <SubmitButton tone="accent" className="h-[54px]">{b ? "Save banner" : "Add banner"}</SubmitButton>
        <Link href="/admin/banners" className="flex h-11 items-center justify-center rounded-xl border border-line-2 bg-white text-[15px] font-semibold">
          Cancel
        </Link>
      </div>
    </ActionForm>
  );
}
