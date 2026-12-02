import { ldJson } from "@/lib/jsonLd";
import PaperCredits from "@/components/papers/PaperCredits";
import type { Metadata } from "next";
import Link from "next/link";
import PaperSearch from "@/components/PaperSearch";
import PaperSiteFrame, { PAPER_SITE_REGISTER } from "@/components/paper-search/PaperSiteFrame";
import { PAPER_TOPICS, PAPER_TOPICS_UPDATED } from "@/content/paperTopics";
import { SITE_NAME, SITE_URL } from "@/lib/site";

const TITLE = "理学療法・作業療法・言語聴覚の論文検索｜日本語で8サイトまとめて無料｜リハ職の論文検索";
const DESCRIPTION =
  "理学療法士・作業療法士・言語聴覚士のための論文検索。日本語で入力すると、英語に自動で翻訳して、PubMed・J-STAGE・CiNiiなど8つの論文サイトを、まとめて検索します。登録不要・無料。新しい順・被引用数順の並べ替え、エビデンスレベルでの絞り込みもできます。";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/paper-search" },
  openGraph: { title: TITLE, description: DESCRIPTION, url: "/paper-search", siteName: "リハ職の論文検索" },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

const SITES = [
  { name: "PubMed", note: "医学・生命科学の論文（米国国立医学図書館）", url: "https://pubmed.ncbi.nlm.nih.gov/" },
  { name: "J-STAGE", note: "日本の学会誌・論文（科学技術振興機構）", url: "https://www.jstage.jst.go.jp/" },
  { name: "CiNii Research", note: "日本の論文・書籍・研究データ（国立情報学研究所）", url: "https://cir.nii.ac.jp/" },
  { name: "Semantic Scholar", note: "学術論文の検索（AI2）", url: "https://www.semanticscholar.org/" },
  { name: "Europe PMC", note: "生命科学の論文（欧州）", url: "https://europepmc.org/" },
  { name: "OpenAlex", note: "学術論文の、オープンなデータ", url: "https://openalex.org/" },
  { name: "ClinicalTrials.gov", note: "臨床試験の登録", url: "https://clinicaltrials.gov/" },
  { name: "DOAJ", note: "オープンアクセスの雑誌", url: "https://doaj.org/" },
];

// 変換の例は、実際の検索（2026-12-02）の結果。「脳卒中 歩行」のように、一部が日本語のまま残る言葉もある
const EXAMPLE = { ja: "変形性膝関節症 運動療法", en: "knee osteoarthritis exercise therapy" };

// 特徴。access: 登録なしで使えるか、無料登録が要るか（要旨の翻訳・AI・保存はログインが必要）
const FEATURES = [
  { icon: "🔤", title: "日本語で入れるだけ。日本語と英語を同時に検索", body: "「変形性膝関節症 運動療法」のように、いつもの言葉で入力。英語の検索語にも自動で直して、J-STAGE・CiNiiは日本語と英語の両方で、PubMedなどは英語で探します。医学用語の用語集を先に使い、足りない部分は機械翻訳で補います。", access: "free" },
  { icon: "🔎", title: "8つのサイトを、同時に検索", body: "PubMed・J-STAGE・CiNii Researchなど8サイトを、1回の検索でまとめて探します。サイトごとに開いて、同じ言葉を入れ直す手間がありません。", access: "free" },
  { icon: "🌐", title: "英語の論文も、題名が日本語で読める", body: "検索結果の英語の題名を、自動で日本語に翻訳して表示します（機械翻訳）。気になる論文を、ひと目で選べます。", access: "free" },
  { icon: "📄", title: "要旨も、ボタンひとつで日本語に", body: "論文の要旨（アブストラクト）を、「日本語に翻訳」を押すだけで日本語に。長い英文を、最初から読まずに済みます。数値や結論は、原文でも確かめてください。", access: "register" },
  { icon: "💬", title: "AIに聞くと、論文を根拠に答える", body: "「脳卒中の歩行練習は、効果がある？」と文章で質問すると、AIが論文を探し、見つかった論文の要旨をもとに、出典つきで答えます。続けて質問もできます。使う前に、AIへ送る内容の確認があります。", access: "register" },
  { icon: "↕️", title: "新しい順・引用数順、エビデンスレベルで絞る", body: "発表が新しい順、引用数が多い順に並べ替え。エビデンスレベルでの絞り込みもできます（推定を含みます。必ず原文で確かめてください）。", access: "free" },
] as const;

const HERO_POINTS = [
  { icon: "🔤", title: "日本語で入れるだけ", body: "日本語と英語の論文を、同時に検索" },
  { icon: "🔎", title: "8サイトを同時に検索", body: "PubMed・J-STAGE・CiNiiなどを、1回の検索で" },
  { icon: "🌐", title: "題名も要旨も日本語に", body: "英語の論文を、日本語で選んで読める" },
  { icon: "💬", title: "AIに聞ける", body: "論文を根拠に、出典つきで答える" },
] as const;

const STEPS = [
  { title: "日本語で、検索語を入れる", body: "「変形性膝関節症」「脳卒中 歩行」など、いつもの言葉で大丈夫です。英語でも検索できます。" },
  { title: "英語に翻訳して、日英で同時に検索", body: "日本語を、英語に自動で翻訳します。J-STAGE・CiNiiは日本語と英語の両方で、PubMedなどは英語で、8つのサイトを同時に検索します。" },
  { title: "新しい順・被引用数順で見て、原文へ", body: "気になる論文は、掲載元のページへ移動します。エビデンスレベルでの絞り込みもできます。" },
];

const FAQS = [
  { q: "登録や料金は、必要ですか？", a: "検索は、登録なしで、無料で使えます（回数に上限があります）。無料登録すると、回数の制限がなくなり、論文の保存と、AIでの要約・質問も、このサイトで使えます。" },
  { q: "どのサイトを、検索していますか？", a: "PubMed・J-STAGE・CiNii Research・Semantic Scholar・Europe PMC・OpenAlex・ClinicalTrials.gov・DOAJ の8つです。PEDro・医中誌Web（有料）・Google Scholarは、検索語を入れた外部リンクで開けます。" },
  { q: "日本語で検索しても、英語の論文は、出ますか？", a: "はい。検索語を英語に自動で翻訳して、英語の論文も、あわせて探します。翻訳は、医学用語の用語集を先に使い、足りない部分は機械翻訳で補います。うまく翻訳されないときは、英語で入れ直してください。" },
  { q: "論文の要旨も、日本語で読めますか？", a: "はい。検索結果の「日本語に翻訳」を押すと、要旨を日本語に翻訳します（無料登録が必要です）。機械翻訳なので、数値や結論は、原文でも確かめてください。題名は、登録なしでも、自動で日本語に翻訳して表示します。" },
  { q: "AIは、何をしてくれますか？", a: "「AIモード」で、聞きたいことを文章で入力すると、AIが論文を探し、見つかった論文の要旨をもとに、出典つきで答えます。無料登録が必要で、使う前に、質問がAI事業者（Google）に送られることへの同意をいただきます。患者さんが分かる情報は、入力しないでください。" },
  { q: "被引用数で、並べ替えられますか？", a: "はい。PubMed・Semantic Scholar・Europe PMC・OpenAlex の論文は、引用された数を取得できます。取得できないサイトの論文は、被引用数順では、後ろに並びます。" },
  { q: "エビデンスレベルは、どう決めていますか？", a: "出版タイプ・登録情報で確実に分かるものと、題名・要約の文面から推定するものがあります。推定は、確実ではありません。「確実に判定できたものだけ」に絞る設定もあります。論文は、必ず、原文で確かめてください。" },
  { q: "患者さんの情報を、入れてもよいですか？", a: "入れないでください。検索語は、外部の論文サイトと、翻訳のサービスに、送られます。" },
];

export default function PaperSearchLanding() {
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: "リハ職の論文検索",
      url: `${SITE_URL}/paper-search`,
      description: DESCRIPTION,
      applicationCategory: "EducationalApplication",
      operatingSystem: "Web",
      inLanguage: "ja",
      offers: { "@type": "Offer", price: "0", priceCurrency: "JPY" },
      featureList: FEATURES.map((f) => f.title),
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: FAQS.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    },
  ];

  return (
    <PaperSiteFrame>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(jsonLd) }} />
      <section className="bg-[var(--lp-g900,#084c5b)] px-5 pb-9 pt-9 text-white sm:pb-11 sm:pt-12">
        <div className="mx-auto max-w-4xl">
          <h1 className="tracking-tight">
            <span className="block text-xs font-bold text-[var(--lp-g200,#aee6ee)]">理学療法・作業療法・言語聴覚の論文検索</span>
            <span className="mt-2 block text-3xl font-bold leading-snug text-white sm:text-5xl">
              リハビリの論文を、
              <br />
              <span className="text-[var(--lp-g200,#aee6ee)]">日本語</span>で、<span className="whitespace-nowrap">8サイトまとめて。</span>
            </span>
          </h1>
          <p className="mt-3 text-sm font-bold text-white sm:text-base">無料。登録なしで、すぐ使えます。</p>

          <ul className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="4つの特徴">
            {HERO_POINTS.map((f) => (
              <li key={f.title} className="rounded-2xl bg-white p-3.5 text-gray-900 shadow-sm sm:p-4">
                <span aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--lp-g100,#d5f2f6)] text-xl">{f.icon}</span>
                <p className="mt-2.5 text-[15px] font-bold leading-snug text-[var(--lp-g900,#084c5b)] [text-wrap:balance] sm:text-base">{f.title}</p>
                <p className="mt-1 text-xs leading-5 text-gray-700 sm:text-[13px]">{f.body}</p>
              </li>
            ))}
          </ul>

          <div className="mt-6 flex flex-col items-start gap-3 sm:flex-row sm:items-center">
            <a href="#search" className="inline-block rounded-full bg-white px-8 py-3.5 text-base font-bold text-[var(--lp-g900,#084c5b)] shadow-sm">
              論文を検索する ↓
            </a>
            <a href="#features-title" className="text-sm font-bold text-white underline underline-offset-4">
              できることを、くわしく見る
            </a>
          </div>
          <p className="mt-3 text-xs leading-6 text-white/90">登録なしの検索は、24時間に5回まで。無料登録すると、回数の制限がなくなります。</p>
        </div>
      </section>

      <section id="search" className="scroll-mt-14 px-5 pb-10 pt-8" aria-label="論文検索">
        <h2 className="mx-auto mb-3 max-w-4xl text-xl font-bold text-[var(--lp-g900,#084c5b)]">いま、検索する</h2>
        <div className="mx-auto max-w-4xl rounded-2xl border border-[var(--lp-g200,#aee6ee)] bg-white p-3 shadow-sm sm:p-5">
          <PaperSearch />
        </div>
      </section>

      <section className="px-5 pb-10" aria-labelledby="features-title">
        <div className="mx-auto max-w-4xl">
          <h2 id="features-title" className="scroll-mt-16 text-2xl font-bold text-[var(--lp-g900,#084c5b)]">できること</h2>
          <p className="mt-1 text-sm leading-7 text-gray-700">日本語で調べて、英語の論文まで、最短で。</p>

          <div className="mt-4 rounded-2xl border-2 border-[var(--lp-g200,#aee6ee)] bg-white p-4 sm:p-5">
            <p className="text-sm font-bold text-[var(--lp-g900,#084c5b)]">たとえば、こう動きます</p>
            <ol className="mt-3 grid items-stretch gap-2 sm:grid-cols-[1fr_auto_1fr_auto_1fr]">
              <li className="rounded-xl bg-[var(--lp-g50,#eefafc)] p-3">
                <p className="text-xs font-bold text-[var(--lp-g700,#0b7a90)]">① 日本語で入力</p>
                <p className="mt-1 text-base font-bold text-gray-900">{EXAMPLE.ja}</p>
              </li>
              <li aria-hidden="true" className="flex items-center justify-center text-2xl font-bold text-[var(--lp-g700,#0b7a90)]"><span className="sm:hidden">↓</span><span className="hidden sm:inline">→</span></li>
              <li className="rounded-xl bg-[var(--lp-g50,#eefafc)] p-3">
                <p className="text-xs font-bold text-[var(--lp-g700,#0b7a90)]">② 英語に自動で翻訳</p>
                <p className="mt-1 text-base font-bold text-gray-900">{EXAMPLE.en}</p>
              </li>
              <li aria-hidden="true" className="flex items-center justify-center text-2xl font-bold text-[var(--lp-g700,#0b7a90)]"><span className="sm:hidden">↓</span><span className="hidden sm:inline">→</span></li>
              <li className="rounded-xl bg-[var(--lp-g50,#eefafc)] p-3">
                <p className="text-xs font-bold text-[var(--lp-g700,#0b7a90)]">③ 8サイトを同時に検索</p>
                <p className="mt-1 text-xs leading-5 text-gray-800">{SITES.map((x) => x.name).join("・")}</p>
              </li>
            </ol>
            <p className="mt-3 text-sm leading-7 text-gray-800">そのあと、英語の題名を日本語で表示。気になる論文は、要旨を日本語に翻訳したり、AIに質問したりできます。</p>
          </div>

          <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <li key={f.title} className="flex flex-col rounded-2xl border border-gray-300 bg-white p-4">
                <div className="flex items-start justify-between gap-2">
                  <span aria-hidden="true" className="text-2xl leading-none">{f.icon}</span>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${f.access === "free" ? "bg-[var(--lp-g700,#0b7a90)] text-white" : "border border-amber-500 bg-amber-50 text-amber-900"}`}>
                    {f.access === "free" ? "登録なしで使える" : "無料登録で使える"}
                  </span>
                </div>
                <h3 className="mt-3 text-base font-bold leading-snug text-[var(--lp-g900,#084c5b)]">{f.title}</h3>
                <p className="mt-1 text-sm leading-7 text-gray-800">{f.body}</p>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm leading-7 text-gray-700">登録なしの検索は、24時間に5回までです。無料登録すると、回数の制限がなくなり、論文の保存もできます。</p>
        </div>
      </section>

      <section className="px-5 pb-10">
        <div className="mx-auto max-w-4xl">
          <h2 className="text-xl font-bold">使い方（3ステップ）</h2>
          <ol className="mt-4 grid gap-3 sm:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="rounded-2xl border border-gray-200 bg-white p-4">
                <span aria-hidden="true" className="flex h-8 w-8 items-center justify-center rounded-full bg-relight-gradient text-sm font-bold">{i + 1}</span>
                <h3 className="mt-3 text-base font-bold">{s.title}</h3>
                <p className="mt-1 text-sm leading-7 text-gray-700">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="px-5 pb-10">
        <div className="mx-auto max-w-4xl">
          <h2 className="text-xl font-bold">テーマから探す</h2>
          <p className="mt-1 text-sm leading-7 text-gray-600">よく探されるテーマの、検索語と、関連する言葉をまとめました。</p>
          <ul className="mt-4 flex flex-wrap gap-2">
            {PAPER_TOPICS.map((t) => (
              <li key={t.slug}>
                <Link href={`/paper-search/topics/${t.slug}`} className="inline-block rounded-full border border-teal-200 bg-white px-4 py-2 text-sm font-medium text-teal-900 hover:bg-teal-50">
                  {t.ja}
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm">
            <Link href="/paper-search/topics" className="font-bold text-teal-800 underline">テーマの一覧を見る →</Link>
          </p>
        </div>
      </section>

      <section className="px-5 pb-10">
        <div className="mx-auto max-w-4xl">
          <h2 className="text-xl font-bold">検索している、8つのサイト</h2>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {SITES.map((s) => (
              <li key={s.name} className="rounded-xl border border-gray-200 bg-white p-3">
                <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-sm font-bold text-teal-900 underline">{s.name}</a>
                <p className="mt-0.5 text-xs leading-5 text-gray-600">{s.note}</p>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs leading-6 text-gray-500">各サイトが公開しているデータから、題名・要旨などを取得して表示します。論文の本文は、掲載元のページで読みます。</p>
          <div className="mt-2"><PaperCredits /></div>
        </div>
      </section>

      <section className="px-5 pb-10">
        <div className="mx-auto max-w-4xl">
          <h2 className="text-xl font-bold">よくある質問</h2>
          <dl className="mt-4 space-y-3">
            {FAQS.map((f) => (
              <div key={f.q} className="rounded-2xl border border-gray-200 bg-white p-4">
                <dt className="text-sm font-bold">{f.q}</dt>
                <dd className="mt-1 text-sm leading-7 text-gray-700">{f.a}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="bg-[var(--lp-g900,#134e5a)] px-5 py-12 text-white">
        <div className="mx-auto max-w-4xl text-center">
          <h2 className="text-xl font-bold text-white">見つけた論文を、保存して、AIで読む</h2>
          <p className="mx-auto mt-2 max-w-xl text-sm leading-7 text-white/85">
            無料登録すると、回数の制限なしで検索でき、論文の保存と、AIでの要約・質問（論文を根拠に、出典つき）が使えます。認定の取得・更新の進み具合は、「リハ職の資格チェックリスト」で管理できます。
          </p>
          <Link href={PAPER_SITE_REGISTER} className="mt-5 inline-block rounded-full bg-white px-7 py-3.5 text-sm font-bold text-gray-900">
            無料で登録する（1分）
          </Link>
          <Link href="/nintei" className="mt-3 block text-sm font-bold text-white underline">リハ職の資格チェックリストを見る →</Link>
        </div>
      </section>

      <p className="px-5 py-6 text-center text-xs text-gray-500">最終更新: {PAPER_TOPICS_UPDATED}</p>
    </PaperSiteFrame>
  );
}
