import Link from "next/link";
import SiteHeaderActions from "@/components/site/SiteHeaderActions";
import InstallBanner from "@/components/site/InstallBanner";
import SiteMenu from "@/components/site/SiteMenu";
import { SITES, siteRegisterHref } from "@/lib/standaloneSites";

// 論文検索サイトの、共通の枠（ヘッダー・フッター）。Re:lightの「入口」であることは、小さく示す
const REGISTER = siteRegisterHref(SITES.paper);

type Site = { brand: string; brandShort?: string; href: string; register: string; blurb: string; links: { href: string; label: string }[]; note?: string; audience?: string; actions?: React.ReactNode; menu?: React.ReactNode; badge?: React.ReactNode; footerLinks?: { href: string; label: string }[] };

// フッターの共通リンク（サイトごとのリンクと重なるものは、1回だけ出す）
const COMMON_LINKS = [
  { href: "/paper-search", label: "論文検索" },
  { href: "/nintei", label: "資格チェックリスト" },
  { href: "/ot-soudan?utm_source=footer&utm_medium=web&utm_campaign=ot-soudan", label: "でぐちのOT相談室" },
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
  brand: SITES.paper.brand,
  href: "/paper-search",
  register: REGISTER,
  blurb: "が運営しています。アカウントはアプリと共通で、1つのアカウントで使えます。",
  audience: "理学療法士・作業療法士・言語聴覚士・学生",
  links: [{ href: "/paper-search/topics", label: "テーマから探す" }],
  actions: <SiteHeaderActions siteKey="paper" />,
  menu: <SiteMenu siteKey="paper" />,
};

// 論文検索サイト・認定PTガイドなど、アプリの外から来た人向けの公開ページの共通の枠
export default function PaperSiteFrame({ children, site = PAPER_SITE }: { children: React.ReactNode; site?: Site }) {
  return (
    // フッターは、ページが短くても、画面の一番下に付くようにする（main が余白を埋める）
    <div className="flex min-h-screen flex-col bg-[#f6fbfc] text-gray-900">
      <header className="sticky top-0 z-30 border-b border-[var(--lp-g100,#e0f2f4)] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-12 max-w-4xl items-center justify-between gap-2 px-4 sm:gap-3 sm:px-5">
          {/* 3本線は、Re:light のLPと同じ左上（サイト名の左） */}
          <div className="flex items-center gap-1">
            {site.menu}
            <Link href={site.href} className="whitespace-nowrap text-sm font-bold tracking-tight text-gray-900 sm:text-base">
              {site.brandShort ? (
                <>
                  <span className="sm:hidden">{site.brandShort}</span>
                  <span className="hidden sm:inline">{site.brand}</span>
                </>
              ) : (
                site.brand
              )}
            </Link>
            {site.badge}
          </div>
          <nav className={`flex items-center text-sm ${site.actions ? "gap-2" : "gap-3"}`} aria-label="メイン">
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
      <InstallBanner />
      <main className="flex-1">{children}</main>
      {/* フッターは短くする。リンクの押せる高さ（32px）は残す */}
      <footer className="border-t border-gray-200 bg-white px-5 py-3 text-center text-xs leading-[1.6] text-gray-600">
        <p>
          このサイトは、{site.audience ?? "理学療法士・理学療法学生"}のための無料アプリ
          <Link href="/" className="mx-1 font-bold underline">Re:light</Link>
          {site.blurb}
        </p>
        <div className="mt-1 flex flex-wrap items-center justify-center gap-x-4">
          {(site.footerLinks ?? [...site.links, ...COMMON_LINKS.filter((c) => !site.links.some((l) => l.href === c.href))]).map((l) => (
            <Link key={l.href} href={l.href} className="inline-flex min-h-8 items-center">{l.label}</Link>
          ))}
        </div>
        <p className="mt-1">{site.note ?? "個人情報や、患者さんが特定される情報は、入れないでください。（論文検索の検索語は、外部の論文サイトと翻訳のサービスに送られます）"}</p>
      </footer>
    </div>
  );
}

export { REGISTER as PAPER_SITE_REGISTER };
export type { Site as GuideSite };
