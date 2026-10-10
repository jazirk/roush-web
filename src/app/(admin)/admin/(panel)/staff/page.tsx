import type { Metadata } from "next";
import { Suspense } from "react";
import { adminLookups, adminStaff } from "@/lib/admin-data";
import { requireStaff } from "@/lib/auth";
import { ActionButton, ActionForm, SubmitButton } from "@/components/admin/forms";
import { Card, Field, inputCls, LoadingPanel, PageHeader, Pill } from "@/components/admin/ui";
import { changePassword, deleteStaff, saveStaff } from "../../actions";

export const metadata: Metadata = { title: "Staff & account" };

const ROLE = { owner: "Owner — everything", manager: "Manager — products, banners, branches", branch: "Branch staff — stock for one branch" } as const;

export default function StaffPage() {
  return (
    <>
      <PageHeader crumb="Roush admin / Staff & account" title="Staff & account" />
      <Suspense fallback={<LoadingPanel />}>
        <Content />
      </Suspense>
    </>
  );
}

async function Content() {
  const me = await requireStaff();
  const isOwner = me.role === "owner";
  const [team, { branches }] = isOwner ? await Promise.all([adminStaff(), adminLookups()]) : [[], { branches: [] }];

  return (
    <div className="flex flex-wrap items-start gap-4.5">
      {isOwner && (
        <Card title="Team" className="flex-[2_1_480px]">
          <ul>
            {team.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center gap-3 border-t border-tile py-3 text-sm first:border-0">
                <span className="flex-[1_1_200px]">
                  <span className="block font-bold">{s.name}</span>
                  <span className="block text-muted">{s.email}</span>
                </span>
                <Pill tone={s.role === "owner" ? "accent" : "neutral"}>
                  {s.role === "branch" ? `Branch · ${s.branch ?? "—"}` : s.role === "owner" ? "Owner" : "Manager"}
                </Pill>
                {s.id !== me.id && (
                  <ActionButton
                    action={deleteStaff.bind(null, s.id)}
                    confirm={`Remove ${s.name}'s access?`}
                    className="h-9 rounded-[10px] border border-[#e5b8a3] px-3 text-[13px] font-semibold text-[#9a3412]"
                  >
                    Remove
                  </ActionButton>
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}
      <div className="flex flex-[1_1_320px] flex-col gap-4.5">
        {isOwner && (
          <Card title="Add staff">
            <ActionForm action={saveStaff} resetOnSuccess className="flex flex-col gap-3">
              <Field label="Name">
                <input name="name" className={inputCls} />
              </Field>
              <Field label="Email">
                <input name="email" type="email" className={inputCls} />
              </Field>
              <Field label="Role">
                <select name="role" defaultValue="manager" className={inputCls}>
                  {Object.entries(ROLE).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Branch (for branch staff)">
                <select name="branchId" className={inputCls}>
                  <option value="">—</option>
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.nameEn}, {b.emirateEn}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Temporary password" hint="At least 10 characters. Ask them to change it after signing in.">
                <input name="password" type="text" autoComplete="off" className={inputCls} />
              </Field>
              <SubmitButton>Add staff member</SubmitButton>
            </ActionForm>
          </Card>
        )}
        <Card title="Change your password">
          <ActionForm action={changePassword} resetOnSuccess className="flex flex-col gap-3">
            <Field label="Current password">
              <input name="current" type="password" autoComplete="current-password" className={inputCls} />
            </Field>
            <Field label="New password" hint="At least 10 characters.">
              <input name="next" type="password" autoComplete="new-password" className={inputCls} />
            </Field>
            <SubmitButton>Change password</SubmitButton>
          </ActionForm>
        </Card>
      </div>
    </div>
  );
}
