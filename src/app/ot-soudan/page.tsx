import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import OtSoudanLineButton from "@/components/OtSoudanLineButton";
import { OT_SOUDAN_LINE_URL } from "@/lib/otSoudan";
import OtSoudanMenu from "@/components/OtSoudanMenu";
import OtSoudanTracker from "@/components/OtSoudanTracker";
import { ldJson } from "@/lib/jsonLd";
import { CROSS_LINKS } from "@/lib/standaloneSites";
import { SITE_NAME, SITE_URL } from "@/lib/site";

const TITLE = "でぐちのOT相談室｜作業療法士のための個別相談（LINE・無料モニター）";
const DESCRIPTION =
  "評価で何を見るか、次のリハで何を試すか、記録や症例報告のまとめ方。臨床経験15年の訪問OTのでぐちと、LINEで一緒に整理する相談室です。現役の作業療法士・OT学生向け。1週間・1テーマの無料モニター受付中。";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  keywords: ["作業療法士 相談", "OT 相談", "症例報告 まとめ方", "作業療法 評価", "でぐちのOT相談室"],
  alternates: { canonical: "/ot-soudan" },
  openGraph: { title: TITLE, description: DESCRIPTION, url: "/ot-soudan", type: "website", siteName: "Re:light", locale: "ja_JP" },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

const TOPICS = [
  { icon: "🔍", t: "評価で何を見たらいいか" },
  { icon: "🌱", t: "次のリハで何を試すか" },
  { icon: "📝", t: "記録や症例報告を、どうまとめるか" },
];

const PAGE_URL = `${SITE_URL}/ot-soudan`;
const jsonLd = [
  {
    "@type": "WebPage",
    "@id": `${PAGE_URL}#page`,
    url: PAGE_URL,
    name: TITLE,
    description: DESCRIPTION,
    inLanguage: "ja",
    isPartOf: { "@type": "WebSite", name: SITE_NAME, url: SITE_URL },
    breadcrumb: { "@id": `${PAGE_URL}#breadcrumb` },
    mainEntity: { "@id": `${PAGE_URL}#service` },
  },
  {
    "@type": "BreadcrumbList",
    "@id": `${PAGE_URL}#breadcrumb`,
    itemListElement: [
      { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "でぐちのOT相談室", item: PAGE_URL },
    ],
  },
  {
    "@type": "Service",
    "@id": `${PAGE_URL}#service`,
    name: "でぐちのOT相談室",
    serviceType: "作業療法士向けの個別相談（LINE）",
    description: DESCRIPTION,
    url: PAGE_URL,
    audience: { "@type": "Audience", audienceType: "作業療法士・作業療法学生" },
    areaServed: "JP",
    availableChannel: { "@type": "ServiceChannel", serviceUrl: OT_SOUDAN_LINE_URL },
    offers: { "@type": "Offer", name: "1週間・1テーマの無料モニター", price: "0", priceCurrency: "JPY" },
  },
];

// このページ専用の配色（淡いベージュ・濃いグレー・落ち着いた緑）
export default function OtSoudanPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#faf5ea] text-[#3b3b3b]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(jsonLd) }} />
      <OtSoudanTracker />
      <header className="relative border-b border-[#eadfc8] bg-[#faf5ea]">
        <div className="mx-auto flex h-12 max-w-2xl items-center px-5">
          <div className="flex items-center gap-1">
            <OtSoudanMenu />
            <span className="text-sm font-bold">でぐちのOT相談室</span>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <div className="mx-auto max-w-2xl px-5 pt-6">
          <Image
            src="/ot-soudan/banner.jpg"
            alt="現役OT・OT学生のための でぐちのOT相談室。LINEチャットで気軽に相談、1週間の無料モニターあり"
            width={1080}
            height={608}
            priority
            className="h-auto w-full rounded-2xl"
          />
        </div>

        <section className="mx-auto max-w-2xl px-5 pb-10 pt-6 sm:pt-8">
          <p className="text-xs font-bold tracking-wide text-[#4a7c59]">作業療法士・OT学生のための個別相談</p>
          <h1 className="mt-3 text-[26px] font-bold leading-[1.5] tracking-tight [text-wrap:balance] sm:text-4xl">
            「これで合ってる？」を、
            <br />
            一人で抱えなくていい場所。
          </h1>
          <div className="mt-8">
            <OtSoudanLineButton place="hero" />
          </div>
        </section>

        <section className="mx-auto max-w-2xl px-5 pb-10">
          <ul className="space-y-3" aria-label="こんなことを相談できます">
            {TOPICS.map((x) => (
              <li key={x.t} className="flex items-center gap-3 rounded-2xl border border-[#eadfc8] bg-[#fffdf7] px-4 py-3.5">
                <span aria-hidden="true" className="text-xl">{x.icon}</span>
                <span className="text-[15px] font-bold leading-6">{x.t}</span>
              </li>
            ))}
          </ul>
          <div className="mt-6 space-y-4 text-[15px] leading-8">
            <p>
              臨床経験15年の訪問OTのでぐちと、こうした悩みをLINEで一緒に整理する相談室です。
            </p>
            <p>経験年数を問わず、現役の作業療法士や作業療法学生の方にご利用いただけます。</p>
          </div>
        </section>

        <section className="mx-auto max-w-2xl px-5 pb-12">
          <div className="rounded-2xl border border-[#d7e6da] bg-[#f1f7f2] p-5">
            <p className="text-xs font-bold text-[#4a7c59]">はじめての方へ</p>
            <h2 className="mt-1 text-lg font-bold leading-7">1週間・1テーマの無料モニター</h2>
            <p className="mt-2 text-sm leading-7">初めての方は、1週間・1テーマの無料モニターからお試しいただけます。</p>
          </div>
        </section>

        <section className="border-t border-[#eadfc8] bg-[#f4ecda] px-5 py-12">
          <div className="mx-auto max-w-2xl">
            <h2 className="mb-6 text-center text-lg font-bold leading-8">まずは、気軽にのぞいてみてください。</h2>
            <OtSoudanLineButton place="bottom" />
          </div>
        </section>
      </main>

      <footer className="px-5 py-6 text-center text-xs leading-6 text-[#6b665c]">
        <nav aria-label="ほかのサービス" className="mb-3">
          <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1">
            {CROSS_LINKS.filter((c) => !c.href.startsWith("/ot-soudan")).map((m) => (
              <li key={m.href}>
                <Link href={m.href} className="underline underline-offset-4">{m.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <p>
          <Link href="/privacy" className="underline underline-offset-4">プライバシーポリシー</Link>
          <span aria-hidden="true"> ・ </span>
          <Link href="/terms" className="underline underline-offset-4">利用規約</Link>
        </p>
        <p className="mt-1">Re:light（リライト）</p>
      </footer>
    </div>
  );
}
