"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { ADS_ENABLED, ADSENSE_CLIENT, ADSENSE_SLOT, NO_AD_PATH, inlineAds } from "@/lib/ads";
import { isNativeApp } from "@/lib/biometric";

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

// 全ページの内容の下に出る、広告の枠（ログイン・登録・運営などの画面を除く）。ID が未設定のときは、何も出さない。画面の下に固定する広告（アンカー広告）は、下のバーと重なるので使わない
export default function AdSlot() {
  const pathname = usePathname();
  // iPhoneアプリの中では、広告を出さない（調べ終わるまでは null で、何も読み込まない）
  const [inApp, setInApp] = useState<boolean | null>(null);
  useEffect(() => setInApp(isNativeApp()), []);
  const allowed = ADS_ENABLED && inApp === false && !NO_AD_PATH.test(pathname);
  // 画面の中に、広告を直接置いた画面（一問一答・検索）では、この共通の枠は出さない。一問一答は、先生のテストなども、ここでは出さない
  const hasInline = useSyncExternalStore(inlineAds.subscribe, () => inlineAds.get() > 0, () => false);
  const show = allowed && !!ADSENSE_SLOT && !hasInline && !/^\/student\/quiz\/play(\/|$)/.test(pathname);

  useEffect(() => {
    if (!show) return;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // 広告の読み込みの失敗で、画面を壊さない
    }
  }, [pathname, show]);

  // ログイン後の画面では、スクリプトも読み込まない（shortcut: 公開ページで読み込んだあと、アプリの画面へ移ると、スクリプトは残る。自動広告は、アドセンスの管理画面で、アンカー広告だけをオンにする）
  if (!allowed) return null;
  return (
    <>
      <Script
        id="adsense"
        async
        strategy="afterInteractive"
        crossOrigin="anonymous"
        src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`}
      />
      {show && (
        <aside key={pathname} aria-label="広告" className="mx-auto w-full max-w-3xl px-4 pb-24 pt-4">
          <p className="text-[10px] text-gray-400">広告</p>
          <ins className="adsbygoogle" style={{ display: "block" }} data-ad-client={ADSENSE_CLIENT} data-ad-slot={ADSENSE_SLOT} data-ad-format="horizontal" data-full-width-responsive="true" />
        </aside>
      )}
    </>
  );
}
