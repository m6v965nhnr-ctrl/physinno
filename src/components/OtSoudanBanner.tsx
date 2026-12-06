import Link from "next/link";

// でぐちのOT相談室への案内バナー（各サイトのトップに1つ）。縦幅を抑えた、横並び。
// リンクに utm_ の印を付ける。アクセス集計は utm_ だけ残すので、どのバナーから来たかが、ページの閲覧数で分かる。
export type OtSoudanBannerFrom = "top" | "home" | "paper" | "kuchikomi" | "nintei";

export default function OtSoudanBanner({ from, className = "" }: { from: OtSoudanBannerFrom; className?: string }) {
  return (
    <aside className={`flex items-center gap-3 rounded-2xl border border-[#eadfc8] bg-[#faf5ea] px-4 py-2.5 text-[#3b3b3b] ${className}`} aria-label="でぐちのOT相談室のご案内">
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-bold leading-5">臨床の悩み、一人で抱えていませんか？</p>
        <p className="text-[11px] leading-4 text-[#6b665c]">OT向け個別相談・無料モニター受付中</p>
      </div>
      <Link
        href={`/ot-soudan?utm_source=banner-${from}&utm_medium=web&utm_campaign=ot-soudan`}
        className="shrink-0 whitespace-nowrap rounded-full bg-[#4a7c59] px-3.5 py-2 text-xs font-bold !text-white hover:bg-[#3f6b4d]"
      >
        相談室を見る
      </Link>
    </aside>
  );
}
