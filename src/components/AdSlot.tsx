"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ADS_ENABLED, ADSENSE_CLIENT, ADSENSE_SLOT, NO_AD_PATH, inlineAds } from "@/lib/ads";
import { isNativeApp } from "@/lib/biometric";

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

// 全ページの内容の下に、画面に固定で出る、広告の枠（ログイン・登録・運営などの画面を除く）。ID が未設定のときは、何も出さない。
// 下のメニュー（BottomNavWrapper）がある画面では、メニューと重ならないよう、メニューのすぐ上に重ねて出す（globals.css の #ad-bar）
export default function AdSlot() {
  const pathname = usePathname();
  // iPhoneアプリの中では、広告を出さない（調べ終わるまでは null で、何も読み込まない）
  const [inApp, setInApp] = useState<boolean | null>(null);
  useEffect(() => setInApp(isNativeApp()), []);
  const allowed = ADS_ENABLED && inApp === false && !NO_AD_PATH.test(pathname);
  // 画面の中に、広告を直接置いた画面（一問一答・検索）では、この共通の枠は出さない。一問一答は、先生のテストなども、ここでは出さない
  const hasInline = useSyncExternalStore(inlineAds.subscribe, () => inlineAds.get() > 0, () => false);
  const show = allowed && !!ADSENSE_SLOT && !hasInline && !/^\/student\/quiz\/play(\/|$)/.test(pathname);
  const insRef = useRef<HTMLModElement>(null);

  useEffect(() => {
    if (!show) return;
    // すでに処理済みのins（data-adsbygoogle-status）に再度pushすると、「already have ads」のエラーになるため
    if (insRef.current?.getAttribute("data-adsbygoogle-status")) return;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // 広告の読み込みの失敗で、画面を壊さない
    }
  }, [pathname, show]);

  // 固定で出ているあいだ、本文の最後がこのバーに隠れないよう、globals.css で本文の下の余白を広げる
  useEffect(() => {
    const root = document.documentElement;
    if (show) root.setAttribute("data-ad-bar", "");
    else root.removeAttribute("data-ad-bar");
    return () => root.removeAttribute("data-ad-bar");
  }, [show]);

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
        <aside
          key={pathname}
          id="ad-bar"
          aria-label="広告"
          className="pointer-events-auto fixed inset-x-0 z-40 border-t border-gray-100 bg-white/95 px-4 py-1.5 text-center backdrop-blur print:hidden"
        >
          <p className="text-[10px] text-gray-400">広告</p>
          <ins ref={insRef} className="adsbygoogle mx-auto" style={{ display: "inline-block", width: 320, height: 50 }} data-ad-client={ADSENSE_CLIENT} data-ad-slot={ADSENSE_SLOT} />
        </aside>
      )}
    </>
  );
}
