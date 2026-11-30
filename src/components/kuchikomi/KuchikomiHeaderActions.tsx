"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

const SUB = "whitespace-nowrap rounded-full border border-gray-300 bg-white px-3 py-2 text-xs font-bold text-gray-800 max-[359px]:hidden"; // とても狭い画面では、メニューの中だけに出す

// ヘッダーの右側。登録前は「ログイン」、ログイン中は「マイページ」。「口コミを書く」は常に出す。右端の3本線で、ほかのページと Re:light へ移る
export default function KuchikomiHeaderActions() {
  const [loggedIn, setLoggedIn] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const menu = [
    { href: "/kuchikomi", label: "リハ職の本音のトップ" },
    { href: "/kuchikomi/write", label: "口コミを書く" },
    { href: "/kuchikomi/ranking", label: "項目ごとのランキング" },
    loggedIn ? { href: "/kuchikomi/mypage", label: "マイページ" } : { href: "/kuchikomi/login", label: "ログイン" },
    { href: "/", label: "Re:light（アプリ）" },
  ];

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setLoggedIn(!!data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, session) => setLoggedIn(!!session));
    return () => data.subscription.unsubscribe();
  }, []);

  return (
    <>
      <Link href={loggedIn ? "/kuchikomi/mypage" : "/kuchikomi/login"} className={SUB}>{loggedIn ? "マイページ" : "ログイン"}</Link>
      <Link href="/kuchikomi/write" className="whitespace-nowrap rounded-full bg-relight-gradient px-3 py-2 text-xs font-bold">口コミを書く</Link>
      <button type="button" aria-label="メニュー" aria-expanded={open} aria-controls="kuchikomi-menu" onClick={() => setOpen((o) => !o)} className="-mr-2 flex h-10 w-10 shrink-0 flex-col items-center justify-center gap-[5px] rounded-full hover:bg-gray-100">
        <span className="block h-0.5 w-5 rounded bg-gray-900" />
        <span className="block h-0.5 w-5 rounded bg-gray-900" />
        <span className="block h-0.5 w-5 rounded bg-gray-900" />
      </button>
      {open && (
        // ヘッダー(sticky)の真下に、横幅いっぱいで出す
        <ul id="kuchikomi-menu" className="absolute inset-x-0 top-full border-t border-gray-100 bg-white px-5 py-1 shadow-md">
          {menu.map((m) => (
            <li key={m.href}>
              <Link href={m.href} onClick={() => setOpen(false)} className="block border-b border-gray-100 py-3 text-sm font-bold text-gray-900 [li:last-child_&]:border-b-0">
                {m.label} <span aria-hidden="true" className="text-gray-500">→</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
