import Link from "next/link";
import type { Metadata } from "next";
import { SITE_NAME } from "@/lib/site";
import { PROF_BODY, PROF_LABEL, SESSION_LABEL, examYear, guideSlug, listGuidePages, reiwa, type Prof } from "@/lib/kokushiGuide";

// 解説ページの一覧（回ごと・午前午後ごとに、5問のページへのリンク）
export function guideIndexMetadata(prof: Prof): Metadata {
  const title = `${PROF_LABEL[prof]}国家試験 過去問の解説一覧｜1ページ5問・選択肢ごとの○×つき`;
  const description = `${PROF_LABEL[prof]}国家試験の過去問を、1ページ5問で、選択肢ごとの○×と理由つきで解説。解説サイト・公的資料と突き合わせて確認し、周辺知識も付けています。ログイン不要。`;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: `/kokushi/${prof}` },
    openGraph: { title, description, url: `/kokushi/${prof}`, type: "website", siteName: SITE_NAME, locale: "ja_JP" },
  };
}

export default function GuideIndex({ prof }: { prof: Prof }) {
  const pages = listGuidePages(prof);
  const exams = [...new Set(pages.map((p) => p.exam))].sort((a, b) => b - a);
  const knownYear = !PROF_BODY[prof]; // judo/anma/harikyu は、回から年を出す式が未確認
  return (
    <main className="min-h-screen bg-[#fafafa] px-5 py-8">
      <div className="mx-auto max-w-3xl">
        <nav aria-label="パンくず" className="text-xs text-gray-500">
          <Link href="/" className="underline">{SITE_NAME}</Link> › <Link href="/kokushi" className="underline">国家試験 過去問</Link> › {PROF_LABEL[prof]}の解説
        </nav>
        <h1 className="mt-3 text-2xl font-black leading-snug text-gray-900 sm:text-3xl">{PROF_LABEL[prof]}国家試験 過去問の解説一覧</h1>
        <p className="mt-2 text-sm leading-7 text-gray-700">
          1ページ5問。「答えと解説」をタップすると、正答、選択肢ごとの○×と理由、ひっかけ注意、覚え方、周辺知識が開きます。ログインは要りません。
        </p>
        {exams.length === 0 && <p className="mt-6 text-sm text-gray-600">解説ページを準備中です。</p>}
        <div className="mt-6 space-y-3">
          {exams.map((exam, i) => (
            <details key={exam} open={i === 0} className="group rounded-2xl border border-gray-200 bg-white">
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-4 text-base font-black text-gray-900 [&::-webkit-details-marker]:hidden">
                <span>第{exam}回{knownYear && `（${examYear(exam)}年・令和${reiwa(exam)}年）`}</span>
                <span aria-hidden className="text-xs text-gray-500 group-open:rotate-180">▼</span>
              </summary>
              <div className="space-y-4 border-t border-gray-100 px-4 py-4">
                {(["am", "pm"] as const).map((ses) => {
                  const list = pages.filter((p) => p.exam === exam && p.session === ses).sort((a, b) => a.from - b.from);
                  if (list.length === 0) return null;
                  return (
                    <div key={ses}>
                      <h2 className="text-sm font-bold text-gray-900">{SESSION_LABEL[ses]}</h2>
                      <ul className="mt-2 flex flex-wrap gap-2 text-xs font-bold">
                        {list.map((p) => (
                          <li key={guideSlug(p)}>
                            <Link href={`/kokushi/${prof}/${guideSlug(p)}`} className="inline-flex min-h-9 items-center rounded-full border border-gray-300 bg-white px-3.5 text-gray-900">問題{p.from}〜{p.to}</Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </details>
          ))}
        </div>
      </div>
    </main>
  );
}
