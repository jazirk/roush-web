"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { getDict, href, pick, type Locale } from "@/lib/i18n";
import { aed, quarter } from "@/lib/money";
import { freeDeliveryLabel, PAYMENT_KEYS, waLink, type StoreSettings } from "@/lib/settings";
import { DeviceArt } from "@/components/icons";
import { useCart } from "./cart";

type BranchOption = { id: number; nameEn: string; nameAr: string; emirateEn: string; emirateAr: string; whatsapp: string; clickCollect: boolean };
type Pay = (typeof PAYMENT_KEYS)[number];
type CartSettings = Pick<StoreSettings, "whatsapp" | "freeDeliveryFils" | "payments">;

export function CartView({ lang, branches, settings }: { lang: Locale; branches: BranchOption[]; settings: CartSettings }) {
  const d = getDict(lang);
  const { items, ready, subtotalFils, setQty, clear } = useCart();
  const collectBranches = branches.filter((b) => b.clickCollect);
  const [fulfil, setFulfil] = useState<"delivery" | "collect">("delivery");
  const [branchId, setBranchId] = useState<number | undefined>(collectBranches[0]?.id);
  const payOptions = PAYMENT_KEYS.filter((k) => settings.payments[k]);
  const [pay, setPay] = useState<Pay>(payOptions[0] ?? "cod");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");

  if (!ready) return <div className="mt-6 h-64 animate-pulse rounded-[20px] bg-white" />;

  if (!items.length) {
    return (
      <div className="mt-6 rounded-[20px] border border-line bg-white p-12 text-center">
        <div className="font-display text-[22px] font-bold">{d.cartEmpty}</div>
        <p className="mt-2 mb-4.5 text-muted-2">{d.cartEmptySub}</p>
        <Link href={href(lang)} className="inline-flex h-12 items-center rounded-2xl bg-ink px-5.5 text-[15px] font-bold text-white">
          {d.continueShopping}
        </Link>
      </div>
    );
  }

  const freeDelivery = fulfil === "collect" || (settings.freeDeliveryFils != null && subtotalFils >= settings.freeDeliveryFils);
  const branch = branches.find((b) => b.id === branchId);

  const order = () => {
    const lines = items.map((i) => `• ${i.qty} × ${i.nameEn}${i.variant ? ` (${i.variant})` : ""} — ${aed(i.priceFils * i.qty)}`);
    const how =
      fulfil === "collect" && branch ? `Click & collect: ${branch.nameEn}, ${branch.emirateEn}` : "Home delivery";
    const text = [
      "New order from roush.ae",
      ...lines,
      `Subtotal: ${aed(subtotalFils)}`,
      how,
      `Payment: ${d.payOptions[pay].label} `.trim(),
      name && `Name: ${name}`,
      phone && `Mobile: ${phone}`,
    ]
      .filter(Boolean)
      .join("\n");
    const target = fulfil === "collect" && branch?.whatsapp ? branch.whatsapp : settings.whatsapp;
    window.open(waLink(target, text), "_blank", "noopener");
    clear();
  };

  return (
    <div className="mt-5 flex flex-wrap items-start gap-6">
      <ul className="flex flex-[1_1_560px] flex-col gap-3">
        {items.map((i) => (
          <li key={`${i.slug}-${i.variant ?? ""}`} className="flex flex-wrap items-center gap-4 rounded-[20px] border border-line bg-white p-4">
            <div className="relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-tile">
              {i.image ? <Image src={i.image} alt="" fill sizes="96px" className="object-cover" /> : <DeviceArt kind={i.icon} className="h-14 w-14" strokeWidth={2} />}
            </div>
            <div className="min-w-0 flex-[1_1_200px]">
              <Link href={href(lang, `/p/${i.slug}`)} className="text-base font-bold">
                {pick(lang, i.nameEn, i.nameAr)}
              </Link>
              {i.variant && <div className="text-sm text-muted">{i.variant}</div>}
              <div className="mt-1 text-sm text-muted">
                {aed(i.priceFils, lang)} {d.each}
              </div>
              <button type="button" onClick={() => setQty(i.slug, i.variant, 0)} className="mt-1.5 h-7 text-[13px] text-muted underline">
                {d.remove}
              </button>
            </div>
            <div className="flex items-center rounded-xl border border-line-2">
              <button type="button" aria-label={d.qtyDown} onClick={() => setQty(i.slug, i.variant, i.qty - 1)} className="h-11 w-11 text-lg">
                −
              </button>
              <span className="min-w-7 text-center font-bold" aria-live="polite">
                {i.qty}
              </span>
              <button type="button" aria-label={d.qtyUp} onClick={() => setQty(i.slug, i.variant, i.qty + 1)} className="h-11 w-11 text-lg">
                +
              </button>
            </div>
            <div className="min-w-[110px] text-end text-[17px] font-bold">{aed(i.priceFils * i.qty, lang)}</div>
          </li>
        ))}
      </ul>

      <aside className="flex flex-[1_1_360px] flex-col gap-4.5 rounded-[20px] border border-line bg-white p-5.5">
        <fieldset>
          <legend className="mb-2.5 text-[15px] font-bold">{d.howWant}</legend>
          <div className="flex flex-col gap-2">
            {(
              [
                ["delivery", d.delivery, d.deliverySub(freeDeliveryLabel(settings))],
                ["collect", d.collect, d.collectSub],
              ] as const
            ).map(([v, label, sub]) => (
              <label key={v} className={`flex cursor-pointer items-center gap-3 rounded-2xl border-2 px-3.5 py-3 ${fulfil === v ? "border-ink" : "border-line"}`}>
                <input type="radio" name="fulfil" checked={fulfil === v} onChange={() => setFulfil(v)} />
                <span>
                  <span className="block text-[15px] font-bold">{label}</span>
                  <span className="block text-[13px] text-muted">{sub}</span>
                </span>
              </label>
            ))}
          </div>
          {fulfil === "collect" && collectBranches.length > 0 && (
            <label className="mt-2.5 block text-sm font-semibold">
              {d.collectFrom}
              <select value={branchId} onChange={(e) => setBranchId(Number(e.target.value))} className="mt-1.5 block h-11 w-full rounded-xl border border-line-2 bg-white px-2.5">
                {collectBranches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {pick(lang, b.nameEn, b.nameAr)}, {pick(lang, b.emirateEn, b.emirateAr)}
                  </option>
                ))}
              </select>
            </label>
          )}
        </fieldset>

        <fieldset>
          <legend className="mb-2.5 text-[15px] font-bold">{d.payment}</legend>
          <div className="flex flex-col gap-2">
            {payOptions.map((k) => (
              <label key={k} className={`flex cursor-pointer items-center gap-3 rounded-2xl border-2 px-3.5 py-3 ${pay === k ? "border-ink" : "border-line"}`}>
                <input type="radio" name="pay" checked={pay === k} onChange={() => setPay(k)} />
                <span>
                  <span className="block text-[15px] font-bold">{d.payOptions[k].label}</span>
                  <span className="block text-[13px] text-muted">{d.payOptions[k].sub}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="grid grid-cols-2 gap-2.5">
          <label className="text-[13px] font-semibold">
            {d.yourName}
            <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" className="mt-1.5 block h-11 w-full rounded-xl border border-line-2 px-3 font-normal" />
          </label>
          <label className="text-[13px] font-semibold">
            {d.yourPhone}
            <input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="tel" dir="ltr" placeholder="+971 5X XXX XXXX" className="mt-1.5 block h-11 w-full rounded-xl border border-line-2 px-3 font-normal" />
          </label>
        </div>

        <div className="flex flex-col gap-2 border-t border-tile pt-3.5 text-[15px]">
          <div className="flex justify-between">
            <span>{d.subtotal}</span>
            <span>{aed(subtotalFils, lang)}</span>
          </div>
          <div className="flex justify-between">
            <span>{d.deliveryLine}</span>
            <span>{freeDelivery ? d.free : d.tbc}</span>
          </div>
          <div className="mt-1 flex justify-between text-xl font-bold">
            <span>{d.total}</span>
            <span>{aed(subtotalFils, lang)}</span>
          </div>
          {pay === "tabby" && <div className="text-[13px] text-muted">{d.tabbyToday(quarter(subtotalFils))}</div>}
        </div>

        <button type="button" onClick={order} className="h-14 rounded-2xl bg-wa text-[17px] font-bold text-white">
          {d.placeOrder}
        </button>
        <p className="text-[13px] text-muted">{d.placeOrderNote}</p>
      </aside>
    </div>
  );
}
