"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { REVIEW_SCORE_KEYS, REVIEW_SCORE_LABEL } from "@/lib/hospitals";
import { listReviewRanking, type RankingRow } from "@/lib/reviewItems";
import { ITEM_ACCENT, RANK_BADGE, RANK_ROW } from "./rankStyle";

const ITEMS = [{ key: "overall_score", label: "総合" }, ...REVIEW_SCORE_KEYS.map((k) => ({ key: k as string, label: REVIEW_SCORE_LABEL[k] }))];

// トップの「ランキングを見る」。押すと開いて、項目ごとの3位まで出す（読み込みは、初めて開いたときだけ）
export default function RankingPreview() {
  const [lists, setLists] = useState<(RankingRow[] | null)[]>(); // undefined=読み込み前、各項目の null=読み込み失敗
  const loading = useRef(false);

  async function load() {
    if (loading.current) return;
    loading.current = true;
    const next = await Promise.all(ITEMS.map((i) => listReviewRanking(i.key, null, null)));
    setLists(next);
    // 失敗した項目があれば、開き直したときに読み直す
    if (next.some((x) => x === null)) loading.current = false;
  }

  return (
    <details className="group" onToggle={(e) => e.currentTarget.open && load()}>
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-center gap-2 rounded-2xl bg-relight-gradient px-4 text-sm font-bold text-gray-900 [&::-webkit-details-marker]:hidden">
        <span className="group-open:hidden">ランキングを見る（項目ごとの3位まで）</span>
        <span className="hidden group-open:inline">ランキングを閉じる</span>
        <span aria-hidden="true" className="transition group-open:rotate-180">▼</span>
      </summary>

      {!lists ? (
        <p className="py-4 text-center text-sm text-gray-500" role="status">読み込み中…</p>
      ) : (
        <>
          <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {ITEMS.map((item, n) => {
              const rows = lists[n];
              const accent = ITEM_ACCENT[n % ITEM_ACCENT.length];
              return (
                <section key={item.key} className={`overflow-hidden rounded-2xl border border-t-[3px] border-gray-200 bg-white pb-2 shadow-sm ${accent.top}`}>
                  <h3 className="px-3 pb-1 pt-2.5 text-sm font-bold tracking-wide text-gray-900">{item.label}</h3>
                  {rows === null ? (
                    <p className="py-1 text-xs text-red-600">読み込めませんでした</p>
                  ) : rows.length === 0 ? (
                    <p className="py-1 text-xs text-gray-500">まだ回答がありません</p>
                  ) : (
                    <ol className="space-y-1 px-2">
                      {rows.slice(0, 3).map((r, i) => (
                        <li key={r.id} className={`rounded-xl ${RANK_ROW[i]}`}>
                          <Link href={`/kuchikomi/${r.id}`} className="flex min-h-9 items-center gap-2 px-1.5 py-1 text-xs hover:underline">
                            <span className={`flex h-6 w-9 shrink-0 items-center justify-center rounded-full text-[11px] ${RANK_BADGE[i]}`}>{i + 1}位</span>
                            <span className="min-w-0 flex-1 text-gray-900">{r.name}</span>
                            <span className="shrink-0 text-right leading-4">
                              <span className="block font-bold text-gray-900">{r.avg_score.toFixed(1)}</span>
                              <span className="block text-[10px] text-gray-500">{r.review_count}件</span>
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ol>
                  )}
                </section>
              );
            })}
          </div>
          <p className="mt-2 text-[11px] leading-5 text-gray-500">口コミの点数の平均（10点満点）です。投稿した人の感想で、施設の優劣を決めるものではありません。件数が少ない順位は、1人の感想で大きく変わります。</p>
          <Link href="/kuchikomi/ranking" className="mt-1 block py-2 text-center text-xs font-bold text-gray-900 underline">10位まで見る・職種や施設の種類で絞る →</Link>
        </>
      )}
    </details>
  );
}
