import type { Metadata } from "next";
import Link from "next/link";
import KuchikomiFrame from "@/components/kuchikomi/KuchikomiFrame";
import { ldJson } from "@/lib/jsonLd";

// 「口コミを書いてもらう」ための説明ページ。働いたことのあるPT・OT・STに、「あなたの口コミで助かる人がいる」を伝える。
// 数字・実在の施設名・実在の人の声は出さない（「たとえば」のイメージは、そう書く）。書く手間も、正直に書く（年齢・年収・残業・ひとこと3つ以上が必要）。
const TITLE = "口コミを書くと、職場選びに悩むリハ職の助けになります｜リハ職の本音";
const DESCRIPTION = "転職や就活で悩むPT・OT・STが知りたいのは、求人票に載らない職場の実際です。働いたことのあるあなたの口コミが、その助けになります。匿名で書けて、書いたあとも編集・削除できます。";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/kuchikomi/why-write" },
  openGraph: { title: TITLE, description: DESCRIPTION, url: "/kuchikomi/why-write", type: "website", siteName: "リハ職の本音", locale: "ja_JP" },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

const FAQS = [
  { q: "本当に匿名ですか？", a: "口コミに、お名前は出ません。職種も、隠せます。登録には職種・名前・メール・パスワードが必要ですが、口コミの画面には出しません。" },
  { q: "悪く書いて、問題になりませんか？", a: "事実を、あなたの経験として書いてください。個人名や、患者さん・利用者さんが分かる内容は書かないでください。書いたあとも、編集・削除できます。" },
  { q: "読んだ人から、連絡が来ますか？", a: "口コミを読んだ人から、匿名の質問が届くことがあります。届くのは、通知を受け取る設定にしているときだけで、返事は任意です。" },
  { q: "登録は、必要ですか？", a: "口コミを書くには、無料の登録（約1分）が必要です。登録のあと、そのまま書けます。読むだけなら、登録なしで、各施設の新しい3件まで読めます。" },
  { q: "学生でも書けますか？", a: "口コミを書けるのは、現役の理学療法士・作業療法士・言語聴覚士です。学生の方は、実習先での経験を、アプリの病院ページの「実習生の声」に書けます。" },
];

const H2 = "text-lg font-black leading-snug text-gray-900 sm:text-xl";
const CTA = "inline-block rounded-full bg-relight-gradient px-8 py-3.5 text-sm font-bold text-gray-900 shadow-md";

export default function WhyWritePage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebPage", name: TITLE, description: DESCRIPTION, inLanguage: "ja" },
      { "@type": "FAQPage", mainEntity: FAQS.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
    ],
  };
  return (
    <KuchikomiFrame>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(jsonLd) }} />
      <article className="px-5 py-6">
        <div className="mx-auto max-w-2xl">
          <section className="rounded-3xl bg-relight-gradient p-5 shadow-sm sm:p-8">
            <p className="text-[11px] font-bold tracking-[0.1em] text-gray-900/70">働いたことのある、PT・OT・STのあなたへ</p>
            <h1 className="mt-1 text-2xl font-black leading-tight text-gray-900 sm:text-4xl">あなたの口コミで、職場選びに悩む<span className="whitespace-nowrap">リハ職</span>が助かります</h1>
            <p className="mt-3 text-sm font-bold leading-7 text-gray-900">
              転職や就活でいちばん知りたいのは、求人票に載らない「実際のところ」。それを教えてくれるのは、働いている人・働いていた人の声だけです。
            </p>
            <Link href="/kuchikomi/write" className="mt-4 inline-block rounded-full bg-white px-8 py-3.5 text-sm font-bold text-gray-900 shadow-md">匿名で口コミを書く</Link>
            <p className="mt-2 text-[11px] leading-5 text-gray-900/70">登録は無料・約1分。お名前は表に出ません。</p>
          </section>

          <section className="mt-8">
            <h2 className={H2}>職場を選ぶとき、先輩や知り合いの話を頼りにしませんでしたか？</h2>
            <p className="mt-2 text-sm leading-7 text-gray-700">
              残業は本当に少ないのか。新人は、きちんと教えてもらえるのか。人間関係は、どうなのか。ひとりで調べるのは、不安なものです。
              いま読まれている口コミも、同じ立場のリハ職が、あとに続く人のために書いたものです。今度は、あなたが「教える側」になれます。
            </p>
          </section>

          <section className="mt-8">
            <h2 className={H2}>たとえば、こんな人が読んでいます</h2>
            <blockquote className="mt-2 rounded-2xl border border-teal-200 bg-teal-50/70 p-4 text-sm leading-7 text-gray-800">
              夜、スマホで転職先を調べている、リハ職3年目。
              「求人票には残業が少ないと書いてあるけれど、本当だろうか。入ってから、後悔したくない」。
              <span className="mt-1 block text-[11px] leading-5 text-gray-500">※ イメージです。実在の人の声ではありません。</span>
            </blockquote>
            <p className="mt-3 text-sm leading-7 text-gray-700">
              あなたの「実際は、こうでした」というひとことが、その人の不安を小さくして、納得して選ぶ助けになります。
            </p>
          </section>

          <section className="mt-8">
            <h2 className={H2}>書いたあと、どうなる？</h2>
            <ul className="mt-2 space-y-2 text-sm leading-7 text-gray-700">
              <li className="rounded-2xl border border-gray-200 bg-white p-3.5">書いた口コミが、<b>何回読まれたか、何人に「参考になった」と言われたか</b>を、マイページで見られます（だれが読んだかは、分かりません）。</li>
              <li className="rounded-2xl border border-gray-200 bg-white p-3.5">口コミに、<b>お名前は出ません</b>。職種も、隠せます。</li>
              <li className="rounded-2xl border border-gray-200 bg-white p-3.5">書いたあとも、<b>編集・削除</b>ができます。</li>
            </ul>
          </section>

          <section className="mt-8">
            <h2 className={H2}>いいことも、気になったことも、事実を</h2>
            <p className="mt-2 text-sm leading-7 text-gray-700">
              良かった点は、これから働く人の安心になります。気になった点は、入ってからの「思っていたのと違う」を減らします。どちらも、あなたの経験として、事実を書いてください。
            </p>
            <p className="mt-3 rounded-2xl bg-gray-100 px-4 py-3 text-xs leading-6 text-gray-700">
              お願い：個人名や、患者さん・利用者さんが分かる内容は、書かないでください。悪口ではなく、判断に役立つ事実を、お願いします。
            </p>
          </section>

          <section className="mt-8">
            <h2 className={H2}>書くのに必要なもの</h2>
            <ol className="mt-2 space-y-2 text-sm leading-7 text-gray-700">
              <li className="rounded-2xl border border-gray-200 bg-white p-3.5"><b>点数</b>：職場環境・教育体制・給与・残業・有休・風通し・男女平等・人に紹介できる、を選びます。</li>
              <li className="rounded-2xl border border-gray-200 bg-white p-3.5"><b>年齢（年代）・年収・月の残業</b>を入れます。</li>
              <li className="rounded-2xl border border-gray-200 bg-white p-3.5"><b>ひとこと</b>を、3項目以上（各5文字以上）。長い文章でなくて大丈夫です。</li>
            </ol>
          </section>

          <section className="mt-8">
            <h2 className={H2}>リハ職の本音は、まだ育ち始めたサイトです</h2>
            <p className="mt-2 text-sm leading-7 text-gray-700">
              口コミは、これから集まっていきます。だから、あなたの1件が、ほかの人にとって大きな手がかりになります。「職場選びで、迷う人が、迷わなくていい」場所を、いっしょに作ってください。
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
              <Link href="/kuchikomi/write" className={CTA}>匿名で口コミを書く</Link>
              <Link href="/kuchikomi" className="inline-flex min-h-9 items-center text-sm font-bold text-gray-900 underline">まず、ほかの人の口コミを読む →</Link>
            </div>
          </section>

          <section className="mt-10 pb-4">
            <h2 className={H2}>よくある質問</h2>
            <dl className="mt-2 space-y-2">
              {FAQS.map((f) => (
                <div key={f.q} className="rounded-2xl border border-gray-200 bg-white p-4">
                  <dt className="text-sm font-bold text-gray-900">{f.q}</dt>
                  <dd className="mt-1 text-sm leading-7 text-gray-700">{f.a}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      </article>
    </KuchikomiFrame>
  );
}
