"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CROSS_LINKS } from "@/lib/standaloneSites";

// でぐちのOT相談室の、左上の3本線。Re:light・リハ職の本音・論文検索など、ほかのサービスへ移る（配色は、このページに合わせたベージュ）
export default function OtSoudanMenu() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button type="button" aria-label="メニュー" aria-expanded={open} aria-controls="ot-soudan-menu" onClick={() => setOpen((o) => !o)} className="-ml-2 flex h-10 w-10 shrink-0 flex-col items-center justify-center gap-[5px] rounded-full hover:bg-[#f0e7d3]">
        <span className="block h-0.5 w-5 rounded bg-[#3b3b3b]" />
        <span className="block h-0.5 w-5 rounded bg-[#3b3b3b]" />
        <span className="block h-0.5 w-5 rounded bg-[#3b3b3b]" />
      </button>
      {open && (
        // ヘッダー（relative）の真下に、横幅いっぱいで出す
        <div id="ot-soudan-menu" className="absolute inset-x-0 top-full z-30 max-h-[calc(100dvh-3rem)] overflow-y-auto border-t border-[#eadfc8] bg-[#fffdf7] px-5 py-1 shadow-md">
          <p className="pt-3 text-[11px] font-bold text-[#6b665c]">ほかのサービス</p>
          <ul>
            {CROSS_LINKS.filter((c) => !c.href.startsWith("/ot-soudan")).map((m) => (
              <li key={m.href}>
                <Link href={m.href} onClick={() => setOpen(false)} className="block border-b border-[#eadfc8] py-3 text-sm font-bold text-[#3b3b3b] [li:last-child_&]:border-b-0">
                  {m.label} <span aria-hidden="true" className="text-[#6b665c]">→</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
