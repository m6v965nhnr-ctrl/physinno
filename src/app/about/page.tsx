import type { Metadata } from "next";
import Link from "next/link";
import { SITE_NAME } from "@/lib/site";
import { ADS_ENABLED } from "@/lib/ads";

export const metadata: Metadata = {
  title: "運営者情報",
  description: `${SITE_NAME}の運営者と、このサイトの方針です。`,
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <main className="min-h-screen bg-[#fafafa] px-6 py-12">
      <div className="mx-auto max-w-2xl">
        <Link href="/" className="text-sm text-gray-400 hover:text-gray-700">
          ← {SITE_NAME}
        </Link>
        <h1 className="mt-8 text-2xl font-semibold tracking-tight text-gray-900">運営者情報</h1>

        <dl className="mt-6 divide-y divide-gray-100 rounded-2xl border border-gray-100 bg-white text-sm">
          <div className="grid grid-cols-[7rem_1fr] gap-3 px-4 py-3">
            <dt className="font-medium text-gray-500">サイト名</dt>
            <dd className="text-gray-900">{SITE_NAME}（リライト）</dd>
          </div>
          <div className="grid grid-cols-[7rem_1fr] gap-3 px-4 py-3">
            <dt className="font-medium text-gray-500">運営者</dt>
            <dd className="text-gray-900">Kazane Akimoto（個人で運営しています）</dd>
          </div>
          <div className="grid grid-cols-[7rem_1fr] gap-3 px-4 py-3">
            <dt className="font-medium text-gray-500">連絡先</dt>
            <dd className="text-gray-900">
              <Link href="/feedback" className="underline underline-offset-2">意見箱</Link>
              から、お送りください（ご意見・誤りのご指摘・削除のご依頼など）。
            </dd>
          </div>
        </dl>

        <section className="mt-8 space-y-3 text-sm leading-7 text-gray-700">
          <h2 className="text-base font-semibold text-gray-900">このサイトについて</h2>
          <p>理学療法士と、理学療法士をめざす学生が、学習や情報収集を無料でできるようにつくっています。国家試験の過去問、論文検索、認定資格の条件、病院・施設の情報と口コミ、評価や疾患のガイドなどを載せています。</p>
          <h2 className="pt-3 text-base font-semibold text-gray-900">情報の扱い方</h2>
          <ul className="list-disc space-y-1 pl-5">
            <li>数字・制度・基準値は、公式の資料や論文の本文で確かめ、出典と確認した日を書いています。</li>
            <li>確認できなかったことは、載せません。載せたものも、誤りや古くなっている可能性があります。気づいたら、意見箱でお知らせください。</li>
            <li>診断や治療の指示ではありません。実際の判断は、医師の指示と、ご自身の評価に従ってください。</li>
            <li>口コミは、投稿した人の個人的な見解です。運営者の見解ではありません（詳しくは<Link href="/terms" className="underline underline-offset-2">利用規約</Link>）。</li>
          </ul>
          <h2 className="pt-3 text-base font-semibold text-gray-900">広告について</h2>
          <p>
            {ADS_ENABLED
              ? "サイトの運営費をまかなうため、広告を掲載しています。広告の内容や掲載の有無が、口コミや解説の内容、並び順に影響することはありません。広告には「広告」と表示します。広告の配信とCookieの扱いは、プライバシーポリシーをご覧ください。"
              : "サイトの運営費をまかなうため、今後、広告を掲載することがあります。広告の内容や掲載の有無が、口コミや解説の内容、並び順に影響することはありません。広告には「広告」と表示します。"}
          </p>
        </section>
      </div>
    </main>
  );
}
