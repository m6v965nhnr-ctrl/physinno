import { ldJson } from "@/lib/jsonLd";
import Link from "next/link";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";
import LpHeader from "@/components/lp/LpHeader";
import LpStickyCta from "@/components/lp/LpStickyCta";
import { BTN_PRIMARY, LpFooter, SECTION_LABEL, SafetySection } from "@/components/lp/LpParts";
import StandaloneRedirect from "@/components/StandaloneRedirect";
import { pickLpEntrance } from "@/lib/lpEntrance";
import { GUIDES } from "@/content/guides/generated";
import OtSoudanBanner from "@/components/OtSoudanBanner";

// トップページ。理学療法士・学生・教員・一般の方、それぞれの専用ページへの入口（内容は、それぞれのページに分けている）

const STATS = [
  { big: "完全無料", small: "登録も基本機能も" },
  { big: "約14.9万", small: "全国の病院・施設を探せる（口コミも）" },
  { big: "8サイト", small: "英語論文も、日本語でまとめて検索" },
  { big: "約4,100問", small: "国試の過去問（第41〜61回）・解説つき" },
];


// 理学療法士・学生が、登録者のほとんどを占めるため、この2つを主役にする
const DOORS = [
  { key: "pt", href: "/for-pt", who: "理学療法士の方へ", sub: "論文検索・認定PTの進捗・職場の口コミ" },
  { key: "student", href: "/for-students", who: "学生の方へ", sub: "国試の過去問4,100問・解説つき" },
];

const OTHER_DOORS = [
  { key: "teacher", href: "/teachers", who: "教員の方へ" },
  { key: "general", href: "/for-general", who: "一般の方へ" },
  { key: "org", href: "/for-org", who: "病院・施設・法人の方へ" },
];

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "WebSite", name: SITE_NAME, url: SITE_URL, inLanguage: "ja", description: SITE_DESCRIPTION },
    {
      "@type": "WebApplication",
      name: SITE_NAME,
      url: SITE_URL,
      applicationCategory: "SocialNetworkingApplication",
      operatingSystem: "Web",
      description: SITE_DESCRIPTION,
      offers: { "@type": "Offer", price: "0", priceCurrency: "JPY" },
    },
  ],
};

export default async function LandingPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const q = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const entrance = pickLpEntrance(one(q.utm_source), one(q.utm_campaign));
  const registerHref = `/register?type=${entrance.register}`;
  // どのリンクから来たかで、並びの先頭（理学療法士／学生）を変える
  const doors = entrance.tab === "student" ? [DOORS[1], DOORS[0]] : DOORS;

  return (
    <main className="lp min-h-screen bg-white text-[var(--lp-ink)]">
      <StandaloneRedirect />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(jsonLd) }} />
      <LpHeader registerHref={registerHref} />

      <section className="relative overflow-hidden bg-gradient-to-b from-[var(--lp-g100)] via-[var(--lp-g50)] to-white">
        <div className="relative mx-auto max-w-5xl px-6 pb-10 pt-9 md:pt-14">
          <h1 className="pt-4 font-bold leading-[1.1] tracking-tight text-[var(--lp-g900)]" style={{ fontSize: "clamp(2.4rem, 12vw, 5.2rem)" }}>
            <span className="whitespace-nowrap">
              <ruby className="text-[1.3em] text-[var(--lp-g700)]">
                PT<rt className="text-[0.26em] font-bold tracking-[0.3em] text-[var(--lp-g600)]">理学療法士</rt>
              </ruby>
              <span className="ml-1">の調べ物を、</span>
            </span>
            <br />
            ぜんぶ無料で。
          </h1>
          <p className="mt-4 text-base font-semibold leading-8 text-[var(--lp-g800)] md:text-lg">
            論文は日本語で一括検索。
            <br />
            認定PTの進捗も、職場の口コミも。
          </p>

          <div className="mt-6">
            <Link href={registerHref} className={BTN_PRIMARY}>
              {entrance.register === "student" ? "学生として" : "理学療法士として"}無料ではじめる
            </Link>
            <p className="mt-2 text-xs leading-6 text-gray-600">メールアドレスだけ・1分。登録すると、認定PTの進捗や、研修・学会の保存、匿名の口コミ投稿まで使えます。</p>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {doors.map((d, i) => (
              <Link
                key={d.key}
                href={d.href}
                {...(i === 0 ? { "data-lp": "primary-entrance" } : {})}
                className={`block rounded-2xl p-4 transition active:scale-[0.99] ${
                  i === 0
                    ? "bg-relight-gradient shadow-[0_8px_20px_rgba(38,169,189,0.35)] hover:brightness-95"
                    : "border-2 border-[var(--lp-g700)] bg-white text-[var(--lp-g900)] hover:bg-[var(--lp-g50)]"
                }`}
              >
                <span className={`block text-[15px] font-bold ${i === 0 ? "text-[var(--on-brand)]" : "text-[var(--lp-g900)]"}`}>{d.who}</span>
                <span className={`mt-1 block text-xs leading-5 ${i === 0 ? "text-[var(--on-brand)]" : "text-gray-600"}`}>{d.sub}</span>
                <span className={`mt-2 inline-block rounded-full px-4 py-1.5 text-xs font-bold ${i === 0 ? "bg-white text-[var(--lp-g800)]" : "bg-relight-gradient"}`}>詳しく見る →</span>
              </Link>
            ))}
          </div>

          <p className="mt-3 text-xs leading-6 text-gray-500">
            {OTHER_DOORS.map((d, i) => (
              <span key={d.key}>
                {i > 0 && "・"}
                <Link href={d.href} className="underline underline-offset-2 hover:text-gray-700">{d.who}</Link>
              </span>
            ))}
          </p>

          <OtSoudanBanner from="top" className="mt-5" />

          <p className="mt-4 text-sm leading-7 text-gray-600">
            <Link href="/guest" className="font-bold text-[var(--lp-g700)] underline underline-offset-4">
              👀 登録せずに、まず触ってみる
            </Link>
            <br />
            気に入ったら、そのまま無料登録へ。
          </p>

        </div>

        <div className="relative mx-auto max-w-5xl px-6 pb-8">
          <p className={SECTION_LABEL}>RE:LIGHT IN NUMBERS</p>
          <dl className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
            {STATS.map((s) => (
              <div key={s.big} className="rounded-2xl border border-[var(--lp-g200)] bg-white px-4 py-3 text-center shadow-sm">
                <dt className="text-xl font-bold text-[var(--lp-g700)] md:text-2xl">{s.big}</dt>
                <dd className="mt-0.5 text-[11px] leading-4 text-gray-600">{s.small}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="bg-white px-6 py-12">
        <div className="mx-auto max-w-3xl">
          <h2 className="text-xl font-bold text-[var(--lp-g900)]">Re:light（リライト）とは</h2>
          <p className="mt-3 text-sm leading-7 text-gray-700">
            Re:light（リライト）は、PT（理学療法士）・OT（作業療法士）・ST（言語聴覚士）のための無料Webアプリです。
            論文を8サイトまとめて検索し、認定・専門PTの進捗、研修・学会、職場の口コミや求人まで、ひとつで調べられます。
            PT・OT・STをめざす学生には、国家試験の過去問が約4,100問（第41〜61回・解説つき）。先生はクラスにテストを配って、誰がどの単元でつまずいているかを見られます。
          </p>
          <p className="mt-3 text-sm leading-7 text-gray-700">
            登録に必要なのはメールアドレスだけで、1分あれば終わります。病院・施設・法人の採用担当の方は、組織として登録すると求人の掲載やPT・OT・STへのスカウトができます。
          </p>
          <p className="mt-3 text-sm leading-7 text-gray-700">
            1年目のPT・OT・STの方には
            <Link href="/columns/first-year-rehab-basics" className="font-bold text-[var(--lp-g700)] underline underline-offset-4">
              リハの前に知っておくこと総まとめ（安全管理・疾患と手術・評価・制度）
            </Link>
            をおすすめしています。出典つきで書いたガイド{GUIDES.length}本の入口になっています。
          </p>
        </div>
      </section>

      <SafetySection registerHref={registerHref} />
      <LpFooter />
      <LpStickyCta registerHref={registerHref} />
    </main>
  );
}
