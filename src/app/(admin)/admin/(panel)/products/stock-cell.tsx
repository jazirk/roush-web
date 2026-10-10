"use client";

import { useState, useTransition } from "react";
import { updateStock } from "../../actions";

/** Inline stock editor: type a number and press Enter or click away to save. */
export function StockCell({ productId, branchId, qty, editable }: { productId: number; branchId: number; qty: number; editable: boolean }) {
  const [value, setValue] = useState(String(qty));
  const [saved, setSaved] = useState(qty);
  const [pending, start] = useTransition();
  const tone = saved === 0 ? "bg-bad" : saved <= 3 ? "bg-warn" : "bg-tile";

  if (!editable) return <span className={`rounded-md px-2 py-1 text-xs font-semibold ${tone}`}>{saved}</span>;

  const commit = () => {
    const n = Math.max(0, Math.trunc(Number(value)) || 0);
    if (n === saved) return setValue(String(n));
    start(async () => {
      await updateStock(productId, branchId, n);
      setSaved(n);
      setValue(String(n));
    });
  };

  return (
    <input
      aria-label="Stock"
      type="number"
      min={0}
      value={value}
      disabled={pending}
      onChange={(e) => setValue(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => e.key === "Enter" && (e.currentTarget.blur(), e.preventDefault())}
      className={`h-8 w-16 rounded-md px-2 text-xs font-semibold ${tone} disabled:opacity-60`}
    />
  );
}
