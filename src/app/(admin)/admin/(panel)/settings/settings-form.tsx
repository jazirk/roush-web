"use client";

import { useState } from "react";
import { saveSettings } from "../../actions";
import { ActionForm, SubmitButton } from "@/components/admin/forms";
import { Card, Field, Grid, inputCls } from "@/components/admin/ui";
import { TRUST_ICON_LABELS, TRUST_ICONS } from "@/components/icons";
import { PAYMENT_KEYS, TRUST_ICON_KEYS, type PaymentKey, type StoreSettings, type TrustIcon } from "@/lib/settings";

const PAYMENT_LABELS: Record<PaymentKey, { label: string; sub: string }> = {
  tabby: { label: "tabby", sub: "Pay in 4. Also shows “or 4 × AED …” under prices." },
  tamara: { label: "tamara", sub: "Split payments. Also shows a line on product pages." },
  card: { label: "Credit / debit card", sub: "Visa, Mastercard" },
  cod: { label: "Cash on delivery", sub: "Pay when the order arrives" },
};

type Msg = { en: string; ar: string };
type Trust = StoreSettings["trust"][number];

const blankTrust = (): Trust => ({ icon: "delivery", titleEn: "", titleAr: "", subEn: "", subAr: "" });
const pad = <T,>(items: T[], n: number, blank: () => T) => [...items, ...Array.from({ length: Math.max(0, n - items.length) }, blank)].slice(0, n);

type Announcement = { id: number; titleEn: string; titleAr: string };

export function SettingsForm({ initial, canEditContact, announcements }: { initial: StoreSettings; canEditContact: boolean; announcements: Announcement[] }) {
  const [phone, setPhone] = useState(initial.phone);
  const [whatsapp, setWhatsapp] = useState(initial.whatsapp);
  const [enquiry, setEnquiry] = useState(initial.enquiryWhatsapp);
  const [email, setEmail] = useState(initial.email);
  const [freeOn, setFreeOn] = useState(initial.freeDeliveryFils != null);
  const [freeAed, setFreeAed] = useState(initial.freeDeliveryFils != null ? String(initial.freeDeliveryFils / 100) : "100");
  const [pay, setPay] = useState(initial.payments);
  const [bar, setBar] = useState<Msg[]>(pad(initial.topBar, 3, () => ({ en: "", ar: "" })));
  const [trust, setTrust] = useState<Trust[]>(pad(initial.trust, 4, blankTrust));

  const setBarField = (i: number, k: keyof Msg, v: string) => setBar((b) => b.map((m, j) => (j === i ? { ...m, [k]: v } : m)));
  const setTrustField = (i: number, k: keyof Trust, v: string) => setTrust((t) => t.map((m, j) => (j === i ? { ...m, [k]: v } : m)));

  const warnings = checkConsistency({ freeOn, freeAed: Number(freeAed), pay, bar, trust, announcements });

  return (
    <ActionForm action={saveSettings} className="flex flex-wrap items-start gap-4.5">
      <div className="flex min-w-0 flex-[2_1_560px] flex-col gap-4">
        <Card title="Contact">
          <div className="flex flex-col gap-3">
            {!canEditContact && (
              <p className="rounded-xl bg-sand px-3.5 py-2.5 text-sm text-muted-2">Only the owner can change contact details, because orders and enquiries are sent to this WhatsApp number.</p>
            )}
            <Grid>
              <Field label="Phone (as shown on the site)">
                <input name="phone" value={phone} onChange={(e) => setPhone(e.target.value)} disabled={!canEditContact} placeholder="+971 50 868 3643" className={inputCls} />
              </Field>
              <Field label="WhatsApp number" hint="Digits with country code, no + or spaces. Orders go here.">
                <input name="whatsapp" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} disabled={!canEditContact} inputMode="numeric" placeholder="971508683643" className={inputCls} />
              </Field>
            </Grid>
            <Field
              label="Enquiry WhatsApp number"
              hint="Product questions go here: “Enquire on WhatsApp”, price, colour and stock questions. Leave empty to use the WhatsApp number above. Branch buttons keep their own numbers."
            >
              <input name="enquiryWhatsapp" value={enquiry} onChange={(e) => setEnquiry(e.target.value)} disabled={!canEditContact} inputMode="numeric" placeholder={whatsapp || "971508684118"} className={`${inputCls} max-w-[320px]`} />
            </Field>
            <Field label="Email">
              <input name="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} disabled={!canEditContact} placeholder="info@roush.ae" className={inputCls} />
            </Field>
            {canEditContact && (
              <div className="flex flex-wrap gap-x-5 gap-y-1">
                {whatsapp.replace(/\D/g, "").length >= 9 && (
                  <a href={`https://wa.me/${whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noopener" className="text-sm font-semibold underline">
                    Test the WhatsApp number ↗
                  </a>
                )}
                {enquiry.replace(/\D/g, "").length >= 9 && (
                  <a href={`https://wa.me/${enquiry.replace(/\D/g, "")}`} target="_blank" rel="noopener" className="text-sm font-semibold underline">
                    Test the enquiry number ↗
                  </a>
                )}
              </div>
            )}
          </div>
        </Card>

        <Card title="Delivery">
          <div className="flex flex-col gap-3">
            <label className="flex items-center gap-2.5 text-sm font-semibold">
              <input type="checkbox" name="freeDelivery" checked={freeOn} onChange={(e) => setFreeOn(e.target.checked)} />
              Offer free delivery
            </label>
            {freeOn && (
              <Field label="Free on orders from (AED)" hint="Use 0 for free delivery on every order. Click & collect is always free.">
                <input name="freeDeliveryAed" value={freeAed} onChange={(e) => setFreeAed(e.target.value)} inputMode="decimal" className={`${inputCls} max-w-[200px]`} />
              </Field>
            )}
            <p className="text-xs text-muted">The cart and the delivery line on product pages use this automatically.</p>
          </div>
        </Card>

        <Card title="Payment options">
          <div className="grid gap-2.5 sm:grid-cols-2">
            {PAYMENT_KEYS.map((k) => (
              <label key={k} className="flex items-start gap-2.5 rounded-xl border border-line-2 p-3 text-sm">
                <input type="checkbox" name={`pay.${k}`} checked={pay[k]} onChange={(e) => setPay((p) => ({ ...p, [k]: e.target.checked }))} className="mt-1" />
                <span>
                  <span className="block font-semibold">{PAYMENT_LABELS[k].label}</span>
                  <span className="block text-xs text-muted">{PAYMENT_LABELS[k].sub}</span>
                </span>
              </label>
            ))}
          </div>
          <p className="mt-2.5 text-xs text-muted">Switched-off options disappear from the cart, the footer and the price lines.</p>
        </Card>

        <Card title="Top bar messages">
          <p className="mb-3 text-xs text-muted">Shown in the thin black bar at the very top. On phones only the first one shows. A live announcement banner is shown first, before these. Clear a message to hide it.</p>
          <div className="flex flex-col gap-3">
            {bar.map((m, i) => (
              <Grid key={i}>
                <Field label={`Message ${i + 1} (EN)`}>
                  <input name={`topBar.${i}.en`} value={m.en} onChange={(e) => setBarField(i, "en", e.target.value)} className={inputCls} />
                </Field>
                <Field label={`Message ${i + 1} (AR)`}>
                  <input name={`topBar.${i}.ar`} dir="rtl" value={m.ar} onChange={(e) => setBarField(i, "ar", e.target.value)} className={inputCls} />
                </Field>
              </Grid>
            ))}
          </div>
        </Card>

        <Card title="Trust strip">
          <p className="mb-3 text-xs text-muted">The row of promises under the hero on the homepage. Clear a title to hide that item.</p>
          <div className="flex flex-col gap-4">
            {trust.map((t, i) => (
              <fieldset key={i} className="flex flex-col gap-3 rounded-xl border border-line p-3.5">
                <legend className="flex items-center gap-2 px-1 text-sm font-bold">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d={TRUST_ICONS[t.icon]} />
                  </svg>
                  Item {i + 1}
                </legend>
                <Field label="Icon">
                  <select name={`trust.${i}.icon`} value={t.icon} onChange={(e) => setTrustField(i, "icon", e.target.value as TrustIcon)} className={`${inputCls} max-w-[260px]`}>
                    {TRUST_ICON_KEYS.map((k) => (
                      <option key={k} value={k}>
                        {TRUST_ICON_LABELS[k]}
                      </option>
                    ))}
                  </select>
                </Field>
                <Grid>
                  <Field label="Title (EN)">
                    <input name={`trust.${i}.titleEn`} value={t.titleEn} onChange={(e) => setTrustField(i, "titleEn", e.target.value)} className={inputCls} />
                  </Field>
                  <Field label="Title (AR)">
                    <input name={`trust.${i}.titleAr`} dir="rtl" value={t.titleAr} onChange={(e) => setTrustField(i, "titleAr", e.target.value)} className={inputCls} />
                  </Field>
                </Grid>
                <Grid>
                  <Field label="Line under it (EN)">
                    <input name={`trust.${i}.subEn`} value={t.subEn} onChange={(e) => setTrustField(i, "subEn", e.target.value)} className={inputCls} />
                  </Field>
                  <Field label="Line under it (AR)">
                    <input name={`trust.${i}.subAr`} dir="rtl" value={t.subAr} onChange={(e) => setTrustField(i, "subAr", e.target.value)} className={inputCls} />
                  </Field>
                </Grid>
              </fieldset>
            ))}
          </div>
        </Card>
      </div>

      <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-4 lg:sticky lg:top-6">
        <Card title="Check before you save">
          {warnings.length ? (
            <ul className="flex flex-col gap-2 text-sm" role="status">
              {warnings.map((w) => (
                <li key={w} className="rounded-xl bg-warn px-3 py-2.5">
                  {w}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">✓ The messages match your delivery and payment settings.</p>
          )}
        </Card>
        <SubmitButton tone="accent" className="h-[54px]">
          Save settings
        </SubmitButton>
        <p className="text-xs text-muted">Changes show on the store as soon as you save.</p>
      </div>
    </ActionForm>
  );
}

/** Finds messages that promise something the settings no longer offer, e.g. “over AED 100” after the limit changed. */
function checkConsistency({
  freeOn,
  freeAed,
  pay,
  bar,
  trust,
  announcements,
}: {
  freeOn: boolean;
  freeAed: number;
  pay: StoreSettings["payments"];
  bar: Msg[];
  trust: Trust[];
  announcements: Announcement[];
}) {
  const texts: { where: string; text: string }[] = [
    ...bar.flatMap((m, i) => [
      { where: `Top bar message ${i + 1}`, text: m.en },
      { where: `Top bar message ${i + 1} (AR)`, text: m.ar },
    ]),
    ...trust.flatMap((t, i) => [
      { where: `Trust item ${i + 1}`, text: `${t.titleEn} ${t.subEn}` },
      { where: `Trust item ${i + 1} (AR)`, text: `${t.titleAr} ${t.subAr}` },
    ]),
    ...announcements.flatMap((a) => [
      { where: `Live announcement banner “${a.titleEn}” (edit it in Homepage & banners)`, text: a.titleEn },
      { where: `Live announcement banner “${a.titleEn}” (AR)`, text: a.titleAr },
    ]),
  ].filter((t) => t.text.trim());

  const out: string[] = [];
  for (const { where, text } of texts) {
    const lower = text.toLowerCase();
    // "Free delivery", "Free UAE delivery", "delivery is free", "توصيل مجاني"…
    const mentionsFree = /free\b.*\bdeliver|deliver.*\bfree\b|توصيل.*مجاني|مجاني.*توصيل/.test(lower);
    if (mentionsFree && !freeOn) out.push(`${where} promises free delivery, but free delivery is switched off.`);
    if (mentionsFree && freeOn && Number.isFinite(freeAed)) {
      const amounts = [...text.matchAll(/(?:AED\s*([\d,]+))|(?:([\d,]+)\s*درهم)/gi)].map((m) => Number((m[1] ?? m[2]).replace(/,/g, "")));
      const wrong = amounts.find((a) => a !== freeAed);
      if (wrong != null) out.push(`${where} says ${wrong} AED, but free delivery starts at ${freeAed} AED.`);
    }
    if (!pay.tabby && /tabby|تابي/.test(lower)) out.push(`${where} mentions tabby, which is switched off.`);
    if (!pay.tamara && /tamara|تمارا/.test(lower)) out.push(`${where} mentions tamara, which is switched off.`);
    if (!pay.cod && /cash on delivery|الدفع عند الاستلام/.test(lower)) out.push(`${where} mentions cash on delivery, which is switched off.`);
  }
  return out;
}
