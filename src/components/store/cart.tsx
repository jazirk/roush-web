"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";

export type CartItem = {
  slug: string;
  nameEn: string;
  nameAr: string;
  priceFils: number;
  image: string | null;
  icon: string;
  variant?: string;
  qty: number;
};

type CartState = {
  items: CartItem[];
  count: number;
  subtotalFils: number;
  ready: boolean;
  add: (item: Omit<CartItem, "qty">, qty?: number) => void;
  setQty: (slug: string, variant: string | undefined, qty: number) => void;
  clear: () => void;
  toast: string | null;
  showToast: (msg: string | null) => void;
};

// ── A tiny localStorage-backed store, read with useSyncExternalStore ──

const KEY = "roush-cart-v1";
const EMPTY: CartItem[] = [];
const listeners = new Set<() => void>();
let cache: CartItem[] | null = null;

function read(): CartItem[] {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    cache = raw ? (JSON.parse(raw) as CartItem[]) : EMPTY;
  } catch {
    cache = EMPTY;
  }
  return cache;
}

function write(next: CartItem[]) {
  cache = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {}
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null;
      cb();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

const noopSubscribe = () => () => {};
const same = (a: CartItem, slug: string, variant?: string) => a.slug === slug && (a.variant ?? "") === (variant ?? "");

const CartContext = createContext<CartState | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const items = useSyncExternalStore(subscribe, read, () => EMPTY);
  const ready = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const add = useCallback((item: Omit<CartItem, "qty">, qty = 1) => {
    const prev = read();
    const found = prev.find((p) => same(p, item.slug, item.variant));
    write(found ? prev.map((p) => (same(p, item.slug, item.variant) ? { ...p, qty: p.qty + qty } : p)) : [...prev, { ...item, qty }]);
  }, []);

  const setQty = useCallback((slug: string, variant: string | undefined, qty: number) => {
    const prev = read();
    write(qty <= 0 ? prev.filter((p) => !same(p, slug, variant)) : prev.map((p) => (same(p, slug, variant) ? { ...p, qty } : p)));
  }, []);

  const value = useMemo<CartState>(
    () => ({
      items,
      ready,
      count: items.reduce((n, i) => n + i.qty, 0),
      subtotalFils: items.reduce((n, i) => n + i.qty * i.priceFils, 0),
      add,
      setQty,
      clear: () => write(EMPTY),
      toast,
      showToast: setToast,
    }),
    [items, ready, add, setQty, toast],
  );

  return <CartContext value={value}>{children}</CartContext>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
