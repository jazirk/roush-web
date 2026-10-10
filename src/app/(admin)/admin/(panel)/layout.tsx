import Link from "next/link";
import { Suspense } from "react";
import { getCurrentStaff } from "@/lib/auth";
import { AdminNav } from "@/components/admin/forms";
import { logout } from "../actions";

const ROLE_LABEL = { owner: "Owner", manager: "Manager", branch: "Branch staff" } as const;

async function SignedIn() {
  const me = await getCurrentStaff();
  if (!me) return null;
  return (
    <div className="text-[13px]">
      <div className="font-semibold text-white">{me.name}</div>
      <div className="text-[#9a9a94]">
        {ROLE_LABEL[me.role]} · {me.email}
      </div>
      <form action={logout} className="mt-2">
        <button type="submit" className="text-[13px] font-semibold text-accent">
          Sign out
        </button>
      </form>
    </div>
  );
}

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="flex shrink-0 flex-col gap-1 bg-ink px-3.5 py-5.5 md:sticky md:top-0 md:h-screen md:w-[248px]">
        <div className="flex items-baseline gap-1.5 px-2.5 pb-5">
          <span className="font-display text-2xl font-bold text-white">ROUSH</span>
          <span className="inline-block h-[7px] w-[7px] rounded-full bg-accent" />
          <span className="ms-1 text-xs text-[#9a9a94]">Admin</span>
        </div>
        <AdminNav />
        <Link href="/en" target="_blank" className="mt-3 px-3 text-[13px] font-semibold text-[#cfcfc9] underline">
          View store ↗
        </Link>
        <div className="mt-auto border-t border-[#2a2b2f] px-3 pt-3.5">
          <Suspense fallback={<div className="h-12" />}>
            <SignedIn />
          </Suspense>
        </div>
      </aside>
      <main className="min-w-0 flex-1 px-4 py-6.5 sm:px-8">{children}</main>
    </div>
  );
}
