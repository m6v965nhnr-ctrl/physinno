import Link from "next/link";

// でぐちのOT相談室への案内バナー（トップ・アプリのホーム・論文検索に置く）。
// リンクに utm_ の印を付ける。アクセス集計は utm_ だけ残すので、どのバナーから来たかが、ページの閲覧数で分かる。
export default function OtSoudanBanner({ from, className = "" }: { from: "top" | "home" | "paper"; className?: string }) {
  return (
    <aside className={`rounded-2xl border border-[#eadfc8] bg-[#faf5ea] p-4 text-[#3b3b3b] ${className}`} aria-label="でぐちのOT相談室のご案内">
      <p className="text-[15px] font-bold leading-6">臨床の悩み、一人で抱えていませんか？</p>
      <p className="mt-1 text-xs leading-5 text-[#6b665c]">OT向け個別相談・無料モニター受付中</p>
      <Link
        href={`/ot-soudan?utm_source=banner-${from}&utm_medium=web&utm_campaign=ot-soudan`}
        className="mt-3 inline-block rounded-full bg-[#4a7c59] px-5 py-2.5 text-sm font-bold !text-white hover:bg-[#3f6b4d]"
      >
        相談室を見る
      </Link>
    </aside>
  );
}
