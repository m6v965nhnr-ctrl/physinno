import Link from "next/link";

// でぐちのOT相談室への案内バナー（各サイトのトップに1つ）。
// でぐちさんのInstagram投稿と近い、温かみのあるイラスト・配色の横長カード（画像ではなく、SVG+CSSで作っている）。
// リンクに utm_ の印を付ける。アクセス集計は utm_ だけ残すので、どのバナーから来たかが、ページの閲覧数で分かる。
export type OtSoudanBannerFrom = "top" | "home" | "paper" | "kuchikomi" | "nintei";

const WORRIES = ["評価や目標設定、これでいい？", "介入のアイデアが思いつかない"];

export default function OtSoudanBanner({ from, className = "" }: { from: OtSoudanBannerFrom; className?: string }) {
  const href = `/ot-soudan?utm_source=banner-${from}&utm_medium=web&utm_campaign=ot-soudan`;

  return (
    <aside
      className={`overflow-hidden rounded-3xl border border-[#eadfc8] bg-gradient-to-br from-[#fff6e8] via-[#fcefe0] to-[#fbe2cc] px-4 py-4 text-[#3b3b3b] sm:px-6 sm:py-5 ${className}`}
      aria-label="でぐちのOT相談室のご案内"
    >
      <div className="flex flex-nowrap items-center gap-3 sm:gap-4">
        <svg viewBox="0 0 64 64" className="h-11 w-11 shrink-0 sm:h-16 sm:w-16" aria-hidden="true">
          <circle cx="32" cy="32" r="32" fill="#f7dcb4" />
          <path d="M8 58c2-13 11-20 24-20s22 7 24 20z" fill="#3f6b4d" />
          <circle cx="32" cy="27" r="13" fill="#f2c391" />
          <path d="M19 23c0-8 6-14 13-14s13 6 13 14c-4-3-8-4-13-4s-9 1-13 4z" fill="#4a3324" />
          <circle cx="27" cy="28" r="1.5" fill="#3b3b3b" />
          <circle cx="37" cy="28" r="1.5" fill="#3b3b3b" />
          <path d="M27 33.5c1.4 1.8 6.6 1.8 8 0" stroke="#3b3b3b" strokeWidth="1.3" fill="none" strokeLinecap="round" />
        </svg>

        <div className="min-w-0 flex-1">
          <p className="hidden text-[11px] font-bold text-[#b2793f] sm:block">現役OT・OT学生のための</p>
          <p className="flex items-center gap-1.5 truncate text-[13px] font-bold leading-5 sm:text-[15px]">
            でぐちのOT相談室
            <svg viewBox="0 0 20 14" className="h-3.5 w-5 shrink-0 text-[#e0935a]" aria-hidden="true">
              <ellipse cx="7" cy="7" rx="7" ry="6" fill="currentColor" opacity="0.25" />
              <circle cx="4.5" cy="7" r="1" fill="currentColor" />
              <circle cx="7" cy="7" r="1" fill="currentColor" />
              <circle cx="9.5" cy="7" r="1" fill="currentColor" />
            </svg>
          </p>
          <ul className="mt-1 hidden gap-3 sm:flex">
            {WORRIES.map((w) => (
              <li key={w} className="flex items-center gap-1 whitespace-nowrap text-[11px] leading-4 text-[#6b665c]">
                <svg viewBox="0 0 16 16" className="h-3 w-3 shrink-0 text-[#4a7c59]" aria-hidden="true">
                  <path d="M3 8.5l3 3 7-7" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {w}
              </li>
            ))}
          </ul>
          <p className="mt-0.5 text-[11px] leading-4 text-[#6b665c] sm:hidden">OT向け個別相談・無料モニター受付中</p>
        </div>

        <div className="flex shrink-0 flex-col items-end gap-1">
          <p className="hidden text-[10px] leading-4 text-[#6b665c] sm:block">無料モニター1週間 → 月額2,980円</p>
          <Link
            href={href}
            className="whitespace-nowrap rounded-full bg-[#06c755] px-3.5 py-2 text-xs font-bold !text-white hover:bg-[#05b34c] sm:px-4"
          >
            相談室を見る
          </Link>
        </div>
      </div>
    </aside>
  );
}
