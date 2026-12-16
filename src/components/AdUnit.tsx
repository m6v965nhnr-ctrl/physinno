"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ADS_ENABLED, ADSENSE_CLIENT, ADSENSE_SLOT, NO_AD_PATH, inlineAds } from "@/lib/ads";
import { isNativeApp } from "@/lib/biometric";

// 画面の中の、決めた場所に置く広告（ボタンの下など）。スクリプトの読み込みは AdSlot が行う。
// iPhoneアプリの中・ID未設定・広告を出さない画面では、何も出さない。置いた画面では、ページ下の共通の枠は出ない
// 上のボタンと広告の間は、押し間違いを防ぐため、広くあける（className の mt-10 など）
export default function AdUnit({ className = "", extra = false }: { className?: string; extra?: boolean }) {
  const pathname = usePathname();
  const [inApp, setInApp] = useState<boolean | null>(null);
  useEffect(() => setInApp(isNativeApp()), []);
  const show = ADS_ENABLED && !!ADSENSE_SLOT && inApp === false && !NO_AD_PATH.test(pathname);
  const insRef = useRef<HTMLModElement>(null);

  useEffect(() => {
    if (!show) return;
    // extra（記事の途中の追加の1つ）は、ページ下の共通の枠を消さない
    if (!extra) inlineAds.add();
    // すでに処理済みのins（data-adsbygoogle-status）に再度pushすると、「already have ads」のエラーになるため
    if (!insRef.current?.getAttribute("data-adsbygoogle-status")) {
      try {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
      } catch {
        // 広告の読み込みの失敗で、画面を壊さない
      }
    }
    return () => {
      if (!extra) inlineAds.remove();
    };
  }, [show, extra]);

  if (!show) return null;
  return (
    <aside aria-label="広告" className={`w-full text-center ${className}`}>
      <p className="text-[10px] text-gray-400">広告</p>
      <ins
        ref={insRef}
        className="adsbygoogle"
        style={{ display: "block" }}
        data-ad-client={ADSENSE_CLIENT}
        data-ad-slot={ADSENSE_SLOT}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </aside>
  );
}
