import type { Metadata } from "next";
import Link from "next/link";
import NinteiFrame from "@/components/site/NinteiFrame";
import { ChecklistPreview, PickPreview, RecordPreview } from "@/components/site/NinteiPreview";
import { ldJson } from "@/lib/jsonLd";
import { SITES, siteRegisterHref } from "@/lib/standaloneSites";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import FaqList from "@/components/FaqList";
import OtSoudanBanner from "@/components/OtSoudanBanner";
import AdUnit from "@/components/AdUnit";

// 段階と制度の変更は、各協会の公式ページを 2026年11月30日に確認したもの（理学療法士の条件は 2026年10月確認）
const CHECKED = "2026年11月30日";
const TITLE = "認定理学療法士・認定作業療法士・認定言語聴覚士の条件と進捗管理｜リハ職の資格チェックリスト";
const DESCRIPTION = "PT・OT・STの認定資格の取得と更新の条件を、協会の公開情報をもとにチェックリストで管理。認定・専門の解説、研修や学会発表の記録、あと何をすればよいかの確認まで無料。（旧名：リハ職の認定ナビ）";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/nintei" },
  openGraph: { title: TITLE, description: DESCRIPTION, url: "/nintei", type: "website", siteName: SITES.nintei.brand, locale: "ja_JP" },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

const TRACKS = [
  {
    job: "理学療法士（PT）",
    stages: "登録理学療法士 → 認定理学療法士 → 専門理学療法士",
    now: "分野を選んで、取得と更新の条件を管理できます。更新の点数は、記録した実績から自動で合計します（条件は2026年10月確認）。",
    links: [{ href: "/certified-pt", label: "認定理学療法士の取り方" }, { href: "/nintei/guide/specialist-pt", label: "専門理学療法士の13分野と条件" }, { href: "/nintei/guide/registered-pt", label: "登録理学療法士の条件" }, { href: "https://www.japanpt.or.jp/pt/lifelonglearning/new/", label: "日本理学療法士協会の公式ページ" }],
  },
  {
    job: "作業療法士（OT）",
    stages: "登録作業療法士 → 認定作業療法士 → 専門作業療法士（12分野）",
    now: "登録は2027年4月以降に始まります。2026年度末までの生涯教育制度は、2027年度から新しい制度に移ります（認定・専門の制度は変更なし、と協会は案内しています）。ポイントや単位は、自分で数を入れます。",
    links: [{ href: "/nintei/guide/certified-ot", label: "認定作業療法士の取り方と更新" }, { href: "/nintei/guide/specialist-ot", label: "専門作業療法士の12分野と条件" }, { href: "/nintei/guide/registered-ot", label: "登録作業療法士の条件" }, { href: "https://www.jaot.or.jp/continuing_education/page6724", label: "日本作業療法士協会の公式ページ" }],
  },
  {
    job: "言語聴覚士（ST）",
    stages: "基礎プログラム → 専門プログラム → 認定言語聴覚士（6領域）",
    now: "2026年度は移行期間で、2027年度から新しいプログラムに完全に移ります。管理できるのは、従来のプログラムと認定の条件です（基礎・専門の従来の要件での申請は2026年度末まで）。新しいプログラムの単位数と、新設の専門言語聴覚士の条件は、まだ載せていません。",
    links: [{ href: "/nintei/guide/certified-st", label: "認定言語聴覚士の取り方と更新" }, { href: "https://www.japanslht.or.jp/lifelong-learning/", label: "日本言語聴覚士協会の公式ページ" }],
  },
];

const STEPS = [
  { t: "目指す資格を選ぶ", d: "職種・資格・分野と、取得か更新かを選ぶと、条件の一覧が出ます。", Preview: PickPreview },
  { t: "済んだものにチェックする", d: "講座の数やポイントは、数を入れます。次にやることが、いちばん上に出ます。", Preview: ChecklistPreview },
  { t: "研修や発表を記録する", d: "名前と日付を残せます。記録は、自分だけに見えます。理学療法士の更新では、入れたポイントを自動で合計します。", Preview: RecordPreview },
];

const FAQS = [
  { q: "無料ですか？", a: "無料です。進み具合を保存するために、会員登録（約1分）が必要です。アカウントは、アプリの「Re:light」と共通です。" },
  { q: "協会の公式サービスですか？", a: "いいえ。各協会の公開情報をもとに、運営が作った目安です。協会の会員ページの記録とは、つながっていません。受講や申請の記録・最終の判定は、協会のページで確認してください。" },
  { q: "条件は正しいですか？", a: `作業療法士と言語聴覚士の条件は${CHECKED}、理学療法士の条件は2026年10月に、協会の公開情報で確認しました。公開の資料どうしで食い違う数字は載せず、協会の手引きを案内しています。制度は変わるので、申請の前に必ず最新の案内を確認してください。間違いに気づいたら、お問い合わせから教えてください。` },
  { q: "「リハ職の認定ナビ」と、同じサービスですか？", a: "はい、同じサービスです。名前を「リハ職の資格チェックリスト」に変えました。中身は同じで、これまでのアカウントと記録も、そのまま使えます。" },
  { q: "一覧にない資格も管理できますか？", a: "「その他（自分で設定）」で、名前・必要な回数やポイント・期間を決めて管理できます。" },
];

export default function NinteiTop() {
  const register = `${siteRegisterHref(SITES.nintei)}&next=%2Fnintei%2Fmypage`;
  const jsonLd = [
    { "@context": "https://schema.org", "@type": "WebApplication", name: SITES.nintei.brand, alternateName: "リハ職の認定ナビ", url: `${SITE_URL}/nintei`, description: DESCRIPTION, applicationCategory: "EducationalApplication", operatingSystem: "Web", inLanguage: "ja", offers: { "@type": "Offer", price: "0", priceCurrency: "JPY" }, publisher: { "@type": "Organization", name: SITE_NAME } },
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: FAQS.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
  ];

  return (
    <NinteiFrame>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(jsonLd) }} />

      <section className="px-5 pt-5">
        <div className="mx-auto max-w-3xl rounded-3xl bg-relight-gradient p-5 shadow-sm sm:p-8">
          <h1 className="text-gray-900">
            <span className="block text-[11px] font-bold tracking-[0.1em] text-gray-900/70">PT・OT・STの認定資格の条件と進捗管理</span>
            <span className="mt-1 block text-lg font-black leading-none sm:text-2xl">リハ職の</span>
            <span className="block text-3xl font-black leading-tight tracking-tight sm:text-5xl">資格チェックリスト</span>
          </h1>
          <p className="mt-1 text-[11px] font-bold text-gray-900/60">旧名：リハ職の認定ナビ</p>
          <p className="mt-2 text-base font-black leading-snug text-gray-900 sm:text-xl">認定まで、あと何をすればいい？</p>
          <p className="mt-1.5 text-sm font-bold leading-6 text-gray-900">PT・OT・STの認定・専門・登録の条件を、チェックリストにして管理できる無料のサイトです。済んだものにチェックすると、次にやることが分かります。</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href={register} className="rounded-full bg-white px-6 py-3 text-sm font-bold text-gray-900 shadow-md">無料で登録して管理する</Link>
            <Link href="/nintei/mypage" className="rounded-full border border-gray-900/40 px-5 py-3 text-sm font-bold text-gray-900">登録済みの方は、自分の進捗へ</Link>
          </div>
        </div>
      </section>

      <section className="px-5 pt-8">
        <div className="mx-auto max-w-3xl">
          <h2 className="text-xl font-bold text-gray-900">使い方は3ステップ</h2>
          <p className="mt-1 text-xs leading-5 text-gray-600">下の画面は見本です。名前・日付・進み具合はサンプルで、条件の中身は実際の一覧です（理学療法士の条件は2026年10月確認）。</p>
          <p className="mt-2 text-xs font-bold text-gray-700">横にスクロールして、3つの画面を見られます →</p>
          {/* 横スクロール（スマホは画面の端まで広げ、1枚ずつ止まる）。キーボードでも動かせるよう、フォーカスできる */}
          <ol tabIndex={0} aria-label="使い方の3ステップ（横にスクロール）" className="-mx-5 mt-3 flex snap-x snap-mandatory items-start gap-4 overflow-x-auto px-5 pb-3 sm:mx-0 sm:px-0">
            {STEPS.map((s, i) => (
              <li key={s.t} className="w-[82%] max-w-[340px] shrink-0 snap-center space-y-3 sm:w-[340px] sm:snap-start">
                <div>
                  <span aria-hidden="true" className="flex h-8 w-8 items-center justify-center rounded-full bg-relight-gradient text-sm font-bold">{i + 1}</span>
                  <h3 className="mt-2 text-base font-bold text-gray-900">{s.t}</h3>
                  <p className="mt-1 text-sm leading-6 text-gray-700">{s.d}</p>
                </div>
                <s.Preview />
              </li>
            ))}
          </ol>
          <Link href={register} className="mt-6 block rounded-full bg-relight-gradient py-3 text-center text-sm font-bold text-gray-900">無料で登録して管理する</Link>
        </div>
      </section>

      <AdUnit extra className="px-5" />

      <section className="px-5 pt-8">
        <div className="mx-auto max-w-3xl">
          <h2 className="text-xl font-bold text-gray-900">職種ごとの資格</h2>
          <ul className="mt-3 space-y-3">
            {TRACKS.map((t) => (
              <li key={t.job} className="rounded-2xl border border-gray-200 bg-white p-4">
                <h3 className="text-base font-bold text-gray-900">{t.job}</h3>
                <p className="mt-1 text-sm font-semibold leading-6 text-gray-900">{t.stages}</p>
                <p className="mt-1 text-xs leading-5 text-gray-700">{t.now}</p>
                <div className="mt-1 flex flex-wrap gap-x-4">
                  {t.links.map((l) => (
                    l.href.startsWith("/") ? (
                      <Link key={l.href} href={l.href} className="inline-flex min-h-8 items-center text-xs font-bold text-gray-900 underline">{l.label} →</Link>
                    ) : (
                      <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-8 items-center text-xs font-bold text-gray-900 underline">{l.label} ↗</a>
                    )
                  ))}
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[11px] leading-5 text-gray-500">確認日: {CHECKED}（理学療法士の条件は2026年10月）。このサービスは、協会の公式サービスではありません。</p>
        </div>
      </section>

      <div className="px-5 pt-8">
        <OtSoudanBanner from="nintei" className="mx-auto max-w-3xl" />
      </div>

      <section className="px-5 py-10">
        <div className="mx-auto max-w-3xl">
          <h2 className="text-xl font-bold text-gray-900">よくある質問</h2>
          <FaqList faqs={FAQS} className="mt-3" />
          <Link href={register} className="mt-4 block rounded-full bg-relight-gradient py-3 text-center text-sm font-bold text-gray-900">無料で登録して管理する</Link>
          <p className="mt-6 text-xs text-gray-600">
            <Link href="/certified-pt" className="underline">認定理学療法士の分野・費用の解説</Link>
            {" ・ "}
            <Link href="/kokushi" className="underline">理学療法士国家試験の過去問</Link>
          </p>
        </div>
      </section>
    </NinteiFrame>
  );
}
