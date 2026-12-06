"use client";

import { track } from "@vercel/analytics";
import { OT_CLICK_EVENT, OT_SOUDAN_LINE_URL, currentOtFrom, logOt } from "@/lib/otSoudan";

// 公式LINEへのボタン。押された回数を、アクセス集計（Vercel Web Analytics）のイベントで数える。
// 送るのは、どの位置のボタンか（place）と、どこから来たか（from）だけ。個人を特定する情報は送らない。

export default function OtSoudanLineButton({ place }: { place: "hero" | "bottom" }) {
  return (
    <div className="text-center">
      <a
        href={OT_SOUDAN_LINE_URL}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => {
          track(OT_CLICK_EVENT, { place, from: currentOtFrom() });
          logOt("click", place);
        }}
        className="inline-flex min-h-14 w-full items-center justify-center rounded-full bg-[#4a7c59] px-6 py-4 text-base font-bold !text-white shadow-[0_6px_16px_rgba(74,124,89,0.3)] transition hover:bg-[#3f6b4d] active:scale-[0.99] sm:w-auto sm:min-w-80"
      >
        無料モニターに申し込む
      </a>
      <p className="mt-2 text-xs leading-5 text-[#6b665c]">公式LINEから気軽にご相談いただけます</p>
    </div>
  );
}
