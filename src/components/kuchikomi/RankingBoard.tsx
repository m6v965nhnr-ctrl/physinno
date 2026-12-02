"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import StarRating from "@/components/StarRating";
import { PROFESSION_LABEL, type Profession } from "@/lib/account";
import { REVIEW_SCORE_KEYS, REVIEW_SCORE_LABEL } from "@/lib/hospitals";
import { FACILITY_GROUP_LABEL, TYPE_ITEMS, listReviewRanking, type FacilityGroup, type RankingRow } from "@/lib/reviewItems";
import { chipClass } from "@/lib/ui";
import { RANK_BADGE } from "./rankStyle";

const SELECT = "min-h-11 w-full min-w-0 rounded-xl border border-gray-300 bg-white px-3 text-sm text-gray-900";
const FEW = 3; // これより少ない件数は「参考」と出す

export default function RankingBoard() {
  const [item, setItem] = useState("overall_score");
  const [profession, setProfession] = useState<Profession | null>(null);
  const [group, setGroup] = useState<FacilityGroup | null>(null);
  // undefined=読み込み中、null=読み込み失敗。key は、どの条件の結果か（古い結果を出さない）
  const [result, setResult] = useState<{ key: string; rows: RankingRow[] | null }>();

  const common = [{ key: "overall_score", label: "総合" }, ...REVIEW_SCORE_KEYS.map((k) => ({ key: k as string, label: REVIEW_SCORE_LABEL[k] }))];
  const key = `${item}|${profession}|${group}`;
  const rows = result?.key === key ? result.rows : undefined;

  useEffect(() => {
    let alive = true;
    listReviewRanking(item, profession, group).then((r) => alive && setResult({ key, rows: r }));
    return () => {
      alive = false;
    };
  }, [item, profession, group, key]);

  function chooseGroup(next: FacilityGroup | null) {
    setGroup(next);
    // 種類ごとの項目を選んでいたら、別の種類にしたときは総合に戻す
    const keep = ["overall_score", ...REVIEW_SCORE_KEYS, ...(next ? TYPE_ITEMS[next].map((t) => t.key) : [])] as string[];
    if (!keep.includes(item)) setItem("overall_score");
  }

  return (
    <div className="mt-4">
      <div className="grid grid-cols-2 gap-2">
        <select aria-label="職種" value={profession ?? ""} onChange={(e) => setProfession((e.target.value || null) as Profession | null)} className={SELECT}>
          <option value="">すべての職種</option>
          {(["pt", "ot", "st"] as const).map((p) => (
            <option key={p} value={p}>{PROFESSION_LABEL[p]}の口コミ</option>
          ))}
        </select>
        <select aria-label="施設の種類" value={group ?? ""} onChange={(e) => chooseGroup((e.target.value || null) as FacilityGroup | null)} className={SELECT}>
          <option value="">すべての施設</option>
          {Object.entries(FACILITY_GROUP_LABEL).map(([k, label]) => (
            <option key={k} value={k}>{label}</option>
          ))}
        </select>
      </div>
      {!group && <p className="mt-1.5 text-[11px] text-gray-500">施設の種類を選ぶと、その種類ならではの項目（単位ノルマ・訪問件数など）も選べます。</p>}

      <div className="mt-4">
        {[{ title: "項目", list: common }, ...(group ? [{ title: `${FACILITY_GROUP_LABEL[group]}ならではの項目`, list: TYPE_ITEMS[group] }] : [])].map((row, n) => (
          <div key={row.title} className={n > 0 ? "mt-3" : ""}>
            {n > 0 && <p className="mb-1.5 text-xs font-bold text-gray-700">{row.title}</p>}
            <div role="group" aria-label={row.title} className="flex flex-wrap gap-1.5">
              {row.list.map((i) => (
                <button key={i.key} type="button" aria-pressed={item === i.key} onClick={() => setItem(i.key)} className={chipClass(item === i.key)}>{i.label}</button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4" aria-live="polite">
        {rows === undefined && <p className="text-sm text-gray-500" role="status">読み込み中…</p>}
        {rows === null && <p className="text-sm text-red-600">読み込めませんでした。時間をおいて、もう一度お試しください。</p>}
        {rows && rows.length === 0 && (
          <p className="rounded-2xl border border-dashed border-gray-300 bg-white px-4 py-6 text-center text-sm text-gray-700">この条件の口コミは、まだありません。<Link href="/kuchikomi/write" className="ml-1 font-bold underline">最初の口コミを書く</Link></p>
        )}
        {rows && rows.length > 0 && (
          <ol className="space-y-2">
            {rows.map((r, i) => (
              <li key={r.id}>
                <Link href={`/kuchikomi/${r.id}`} className="flex gap-3 rounded-2xl border border-gray-200 bg-white px-4 py-3 transition hover:border-gray-400">
                  <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-black ${i < 3 ? RANK_BADGE[i] : "text-gray-500"}`}>{i + 1}<span className="sr-only">位</span></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-gray-900">{r.name}</span>
                    <span className="mt-0.5 block text-xs text-gray-500">{[r.prefecture, r.city].filter(Boolean).join(" ")}</span>
                    <span className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-gray-700">
                      <StarRating score={r.avg_score} className="text-sm" />
                      <span className="font-bold text-gray-900">{r.avg_score.toFixed(1)} / 10</span>
                      <span>口コミ{r.review_count}件</span>
                      {r.review_count < FEW && <span className="rounded-full border border-gray-300 px-2 py-0.5 text-[10px] text-gray-600">参考（件数が少ない）</span>}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        )}
      </div>
      <p className="mt-4 text-[11px] leading-5 text-gray-500">
        口コミは、投稿した人の感想です。施設の優劣を決めるものではありません。件数が少ない順位は、1人の感想で大きく変わります。職種を選んだときは、職種を隠して投稿した口コミは入りません。
      </p>
    </div>
  );
}
