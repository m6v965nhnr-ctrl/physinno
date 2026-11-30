"use client";

import Link from "next/link";
import useSiteAccount from "@/components/site/useSiteAccount";
import { SITES, type SiteKey } from "@/lib/standaloneSites";

const SUB = "whitespace-nowrap rounded-full border border-gray-300 bg-white px-3 py-2 text-xs font-bold text-gray-800 max-[359px]:hidden"; // とても狭い画面では、メニューの中だけに出す

// ヘッダーの右側。「ログイン／マイページ」と、いちばん使うボタン
export default function SiteHeaderActions({ siteKey }: { siteKey: SiteKey }) {
  const site = SITES[siteKey];
  const account = useSiteAccount(siteKey);
  return (
    <>
      <Link href={account.href} className={SUB}>{account.label}</Link>
      <Link href={site.cta.href} className="whitespace-nowrap rounded-full bg-relight-gradient px-3 py-2 text-xs font-bold">{site.cta.label}</Link>
    </>
  );
}
