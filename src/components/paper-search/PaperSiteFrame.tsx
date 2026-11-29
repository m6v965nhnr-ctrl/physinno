import Link from "next/link";

// 論文検索サイトの、共通の枠（ヘッダー・フッター）。Re:lightの「入口」であることは、小さく示す
const REGISTER = "/register?type=pt&utm_source=paper-site&utm_medium=web&utm_campaign=paper-search";

type Site = { brand: string; href: string; register: string; blurb: string; links: { href: string; label: string }[]; note?: string; audience?: string; actions?: React.ReactNode; footerLinks?: { href: string; label: string }[] };

// フッターの共通リンク（サイトごとのリンクと重なるものは、1回だけ出す）
const COMMON_LINKS = [
  { href: "/paper-search", label: "論文検索" },
  { href: "/certified-pt", label: "認定理学療法士ガイド" },
  { href: "/job-hunting", label: "就活ガイド" },
  { href: "/kuchikomi", label: "リハ職の本音" },
  { href: "/hospital-areas", label: "病院を探す" },
  { href: "/kokushi", label: "国試過去問" },
  { href: "/evidence-levels", label: "エビデンスレベル早見表" },
  { href: "/columns", label: "コラム" },
  { href: "/privacy", label: "プライバシーポリシー" },
  { href: "/terms", label: "利用規約" },
];

const PAPER_SITE: Site = {
  brand: "理学療法の論文検索",
  href: "/paper-search",
  register: REGISTER,
  blurb: "の、論文検索の入口です。",
  links: [{ href: "/paper-search/topics", label: "テーマから探す" }],
};

// 論文検索サイト・認定PTガイドなど、アプリの外から来た人向けの公開ページの共通の枠
export default function PaperSiteFrame({ children, site = PAPER_SITE }: { children: React.ReactNode; site?: Site }) {
  // 専用のフッターを持つサイト（リハ職の本音）は、下を短くする。押す場所の高さ（32px）は残す
  const compact = !!site.footerLinks;
  return (
    // フッターは、ページが短くても、画面の一番下に付くようにする（main が余白を埋める）
    <div className="flex min-h-screen flex-col bg-[#f6fbfc] text-gray-900">
      <header className="sticky top-0 z-30 border-b border-[var(--lp-g100,#e0f2f4)] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-12 max-w-4xl items-center justify-between gap-3 px-5">
          <Link href={site.href} className="text-base font-bold tracking-tight text-gray-900">
            {site.brand}
          </Link>
          <nav className="flex items-center gap-3 text-sm" aria-label="メイン">
            {site.links.map((l) => (
              <Link key={l.href} href={l.href} className="hidden text-gray-600 hover:text-gray-900 sm:inline">
                {l.label}
              </Link>
            ))}
            {/* actions があるサイトは、Re:light への登録ボタンの代わりに、そのサイトのボタンを出す */}
            {site.actions ?? (
              <Link href={site.register} className="rounded-full bg-relight-gradient px-4 py-2 text-xs font-bold">
                Re:lightを無料で使う
              </Link>
            )}
          </nav>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className={`border-t border-gray-200 bg-white px-5 text-center text-xs text-gray-600 ${compact ? "py-3 leading-[1.6]" : "py-8 leading-6"}`}>
        <p>
          このサイトは、{site.audience ?? "理学療法士・理学療法学生"}のための無料アプリ
          <Link href="/" className="mx-1 font-bold underline">Re:light</Link>
          {site.blurb}
        </p>
        <div className={`flex flex-wrap items-center justify-center ${compact ? "mt-1 gap-x-4" : "mt-3 gap-4"}`}>
          {(site.footerLinks ?? [...site.links, ...COMMON_LINKS.filter((c) => !site.links.some((l) => l.href === c.href))]).map((l) => (
            <Link key={l.href} href={l.href} className={compact ? "inline-flex min-h-8 items-center" : undefined}>{l.label}</Link>
          ))}
        </div>
        <p className={compact ? "mt-1" : "mt-3"}>{site.note ?? "個人情報や、患者さんが特定される情報は、入れないでください。（論文検索の検索語は、外部の論文サイトと翻訳のサービスに送られます）"}</p>
      </footer>
    </div>
  );
}

export { REGISTER as PAPER_SITE_REGISTER };
export type { Site as GuideSite };
