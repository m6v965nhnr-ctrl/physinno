"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import AdUnit from "@/components/AdUnit";
import type { GuideQuestionData } from "@/lib/kokushiGuide";

// 疾患・検査・筋・臓器のカード（その場で開く）。開いたときだけ読み込む
const GuideLookups = dynamic(() => import("@/components/kokushi/GuideLookups"), { ssr: false });

// 解説ページの、5問ぶん。答えと解説は「タップで開く」（まず自分で考える）。保存した問題は、この端末の中だけに記録する（登録なし）。
// 広告は、問題3のあと（追加の1つ）。ページ下の共通の枠と合わせて、2つまで
const KEY = (slug: string) => `kokushi-guide:${slug}`;

export default function GuideQuestions({ slug, hasDrill, questions, registerHref }: { slug: string; hasDrill: boolean; questions: GuideQuestionData[]; registerHref: string }) {
  const [saved, setSaved] = useState<Record<number, boolean>>({});
  const [opened, setOpened] = useState<Record<number, boolean>>({}); // 「答えと解説」を、一度でも開いた問題
  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY(slug));
      if (raw) setSaved(JSON.parse(raw));
    } catch {
      // 読み込めなくても、そのまま使える
    }
  }, [slug]);
  const toggleSave = (no: number) => {
    const next = { ...saved, [no]: !saved[no] };
    setSaved(next);
    try {
      localStorage.setItem(KEY(slug), JSON.stringify(next));
    } catch {
      // 保存できなくても、この画面では、使える
    }
  };
  const savedNos = questions.filter((q) => saved[q.no]).map((q) => q.no);

  return (
    <div className="mt-6 space-y-6">
      {questions.map((q, i) => (
        <section key={q.no} id={`q${q.no}`} className="scroll-mt-16 rounded-3xl border border-gray-200 bg-white p-4 sm:p-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-gray-900 px-3 py-1 text-sm font-bold text-white">問題 {q.no}</span>
            {q.topic_tags?.map((t) => (
              <span key={t} className="rounded-full bg-teal-50 px-2.5 py-1 text-[11px] font-semibold text-teal-900">{t}</span>
            ))}
          </div>
          {q.intro && <p className="mt-3 rounded-2xl bg-gray-50 px-4 py-3 text-sm leading-7 text-gray-700">{q.intro}</p>}
          <p className="mt-3 whitespace-pre-line text-base font-semibold leading-8 text-gray-900">{q.stem}</p>
          {q.figures?.map((src) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={src} src={src} alt={`問題${q.no}の図`} loading="lazy" className="mx-auto mt-3 max-h-96 w-auto max-w-full rounded-xl border border-gray-100" />
          ))}
          {!q.choices_in_image && (
            <ol className="mt-3 space-y-1.5">
              {q.choices.map((c, k) => (
                <li key={k} className="flex gap-2 text-[15px] leading-7 text-gray-900">
                  <span className="font-bold text-gray-500">{k + 1}.</span>
                  <span>{c}</span>
                </li>
              ))}
            </ol>
          )}

          <details className="group mt-4 rounded-2xl border border-gray-300" onToggle={(e) => { if (e.currentTarget.open) setOpened((o) => (o[q.no] ? o : { ...o, [q.no]: true })); }}>
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 px-4 text-sm font-bold text-gray-900 [&::-webkit-details-marker]:hidden">
              <span>答えと解説</span>
              <span aria-hidden="true" className="transition group-open:rotate-180">▼</span>
            </summary>
            <div className="space-y-4 border-t border-gray-200 px-4 py-4">
              <p className="text-base font-black text-gray-900">
                正答 <span className="ml-1 rounded-lg bg-teal-100 px-2 py-0.5 text-teal-900">{q.answer.length > 0 ? q.answer.join("・") : "採点除外"}</span>
              </p>
              {q.excluded && <p className="rounded-2xl bg-gray-100 px-3.5 py-3 text-sm leading-7 text-gray-800">厚生労働省の扱い：{q.excluded}</p>}
              {q.caution && <p className="rounded-2xl border border-amber-300 bg-amber-50 px-3.5 py-3 text-sm leading-7 text-amber-950"><b>⚠ 注意：</b>{q.caution}</p>}
              <p className="text-sm leading-7 text-gray-800">{q.explanation.conclusion}</p>
              <div>
                <h3 className="text-sm font-bold text-gray-900">選択肢ごとの解説</h3>
                <ul className="mt-1 divide-y divide-gray-100">
                  {q.explanation.choices.map((c) => (
                    <li key={c.n} className="flex gap-2 py-2 text-sm leading-7 text-gray-800">
                      <span className={`mt-0.5 h-6 w-6 shrink-0 rounded-full text-center text-xs font-bold leading-6 ${c.verdict === "○" ? "bg-teal-500 text-white" : "bg-gray-200 text-gray-700"}`}>{c.n}</span>
                      <span><b>{c.verdict}</b>　{c.why}</span>
                    </li>
                  ))}
                </ul>
              </div>
              {q.explanation.key_points.length > 0 && (
                <div className="rounded-2xl bg-teal-50 p-3.5">
                  <h3 className="text-sm font-bold text-teal-900">この問題の要点</h3>
                  <ul className="mt-1 list-disc space-y-1 pl-5 text-sm leading-7 text-gray-800">
                    {q.explanation.key_points.map((p) => <li key={p}>{p}</li>)}
                  </ul>
                </div>
              )}
              {q.trap && <p className="rounded-2xl bg-amber-50 px-3.5 py-3 text-sm leading-7 text-amber-950"><b>ひっかけ注意：</b>{q.trap}</p>}
              {q.memory_tip && <p className="rounded-2xl bg-sky-50 px-3.5 py-3 text-sm leading-7 text-sky-950"><b>覚え方：</b>{q.memory_tip}</p>}

              {q.related_knowledge.length > 0 && (
                <div>
                  <h3 className="text-sm font-bold text-gray-900">ここも覚える（周辺知識）</h3>
                  <ul className="mt-1 space-y-2">
                    {q.related_knowledge.map((r) => (
                      <li key={r.topic}>
                        <details className="group rounded-2xl border border-gray-200 text-sm leading-7 text-gray-800">
                          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-3 py-2 font-bold text-gray-900 [&::-webkit-details-marker]:hidden">
                            <span>{r.topic}</span>
                            <span aria-hidden className="text-xs text-gray-500 group-open:rotate-180">▼</span>
                          </summary>
                          <div className="border-t border-gray-100 px-3 pb-3 pt-2">
                            <p>{r.note}</p>
                            {r.reference && <p className="mt-1 break-all text-[11px] leading-5 text-gray-500">根拠：{r.reference}</p>}
                          </div>
                        </details>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <details className="rounded-2xl border border-gray-200 text-xs leading-6 text-gray-700">
                <summary className="min-h-10 cursor-pointer px-3 py-2 font-bold text-gray-900">
                  照合した資料（解説サイト{q.sources.filter((x) => x.kind.includes("解説サイト")).length}件・そのほか{q.sources.filter((x) => !x.kind.includes("解説サイト")).length}件）
                </summary>
                <ul className="space-y-1 border-t border-gray-100 px-3 py-2">
                  {q.sources.map((x) => (
                    <li key={x.url} className="break-all">
                      <span className="mr-1 rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-bold text-gray-700">{x.kind}</span>
                      <a href={x.url} target="_blank" rel="noopener noreferrer nofollow" className="underline">{x.title}</a>
                    </li>
                  ))}
                </ul>
              </details>
              {opened[q.no] && (
                <GuideLookups text={[q.intro ?? "", q.stem, ...(q.choices_in_image ? [] : q.choices), q.explanation.conclusion, ...q.explanation.choices.map((c) => c.why), ...q.explanation.key_points, q.trap ?? "", ...q.related_knowledge.map((r) => `${r.topic} ${r.note}`)].join("\n")} />
              )}

              <div className="flex flex-wrap items-center gap-2 border-t border-gray-100 pt-3">
                <button type="button" aria-pressed={!!saved[q.no]} onClick={() => toggleSave(q.no)} className={`min-h-9 rounded-full border px-4 text-xs font-bold ${saved[q.no] ? "border-teal-600 bg-teal-600 text-white" : "border-gray-300 bg-white text-gray-800"}`}>{saved[q.no] ? "★ 保存済み" : "☆ この問題を保存"}</button>
                <span className="text-[11px] text-gray-500">この端末だけに記録</span>
              </div>
            </div>
          </details>
          {i === 2 && <AdUnit extra className="mt-10" />}
        </section>
      ))}

      <section aria-live="polite" className="rounded-3xl bg-relight-gradient p-5 text-gray-900">
        <h2 className="text-base font-black">保存した問題</h2>
        <p className="mt-1 text-sm leading-7">{savedNos.length === 0 ? "見直したい問題は、「保存」を押してください。ここにまとまります。" : `保存：${savedNos.map((n) => `問${n}`).join("・")}`}</p>
        {hasDrill && (
          <>
            <Link href={registerHref} rel="nofollow" className="mt-3 inline-block rounded-full bg-white px-5 py-2.5 text-sm font-bold shadow-sm">無料で登録して、一問一答で復習する</Link>
            <p className="mt-1.5 text-[11px] leading-5 text-gray-900/70">保存は、登録しなくても使えます。登録すると、間違えた問題を、一問一答で繰り返せます（理学療法士の過去問）。</p>
          </>
        )}
        {!hasDrill && <p className="mt-1.5 text-[11px] leading-5 text-gray-900/70">保存は、登録しなくても使えます（この端末だけに記録）。</p>}
      </section>
    </div>
  );
}
