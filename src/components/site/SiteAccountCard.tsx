"use client";

import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { SITES, type SiteKey } from "@/lib/standaloneSites";

// 単体サイトのマイページの下に置く、アカウントの欄（ログアウト・退会）
export default function SiteAccountCard({ siteKey, email }: { siteKey: SiteKey; email: string }) {
  const site = SITES[siteKey];
  async function logout() {
    await supabase.auth.signOut();
    window.location.href = site.base;
  }
  return (
    <section className="rounded-2xl border border-gray-100 bg-white p-4">
      <p className="break-all text-xs text-gray-500">{email}</p>
      <p className="mt-1 text-[11px] leading-4 text-gray-500">アカウントは、アプリの「Re:light」と共通です。</p>
      <div className="mt-3 flex items-center justify-between">
        <button type="button" onClick={logout} className="rounded-full border border-gray-300 px-5 py-2 text-sm font-medium text-gray-800">ログアウト</button>
        <Link href={`${site.base}/mypage/delete`} className="text-xs text-gray-500 underline">退会する</Link>
      </div>
    </section>
  );
}
