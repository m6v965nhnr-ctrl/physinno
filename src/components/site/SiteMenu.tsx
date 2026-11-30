"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import useSiteAccount from "@/components/site/useSiteAccount";
import { CROSS_LINKS, SITES, type SiteKey } from "@/lib/standaloneSites";

// ヘッダーの左上の3本線（Re:light のLPと同じ位置）。このサイトのページ・ほかのサービス・Re:light へ移る
export default function SiteMenu({ siteKey }: { siteKey: SiteKey }) {
  const site = SITES[siteKey];
  const account = useSiteAccount(siteKey);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // マイページは、サイトの中のページと重なるときは、1回だけ出す
  const own = [{ href: site.base, label: `${site.brand}のトップ` }, ...site.menu, ...(site.menu.some((m) => m.href === account.href) ? [] : [account])];
  const others = CROSS_LINKS.filter((c) => c.href !== site.base);

  return (
    <>
      <button type="button" aria-label="メニュー" aria-expanded={open} aria-controls="site-menu" onClick={() => setOpen((o) => !o)} className="-ml-2 flex h-10 w-10 shrink-0 flex-col items-center justify-center gap-[5px] rounded-full hover:bg-gray-100">
        <span className="block h-0.5 w-5 rounded bg-gray-900" />
        <span className="block h-0.5 w-5 rounded bg-gray-900" />
        <span className="block h-0.5 w-5 rounded bg-gray-900" />
      </button>
      {open && (
        // ヘッダー(sticky)の真下に、横幅いっぱいで出す
        <div id="site-menu" className="absolute inset-x-0 top-full max-h-[calc(100dvh-3rem)] overflow-y-auto border-t border-gray-100 bg-white px-5 py-1 shadow-md">
          {[{ title: null, list: own }, { title: "ほかのサービス", list: others }].map((group) => (
            <div key={group.title ?? "own"}>
              {group.title && <p className="pt-3 text-[11px] font-bold text-gray-500">{group.title}</p>}
              <ul>
                {group.list.map((m) => (
                  <li key={m.href}>
                    <Link href={m.href} onClick={() => setOpen(false)} className="block border-b border-gray-100 py-3 text-sm font-bold text-gray-900 [li:last-child_&]:border-b-0">
                      {m.label} <span aria-hidden="true" className="text-gray-500">→</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
