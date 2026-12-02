"use client";

import QualificationCard from "@/components/QualificationCard";
import { PROFESSION_LABEL, type Profession } from "@/lib/account";
import { ACHIEVEMENT_CATEGORY_LABEL, type QualificationTarget } from "@/lib/achievements";
import { KIND_LABEL, MODE_LABEL, PROFESSION_KINDS } from "@/lib/qualificationCatalog";
import { chipClass } from "@/lib/ui";

// 資格チェックリストのトップに置く「実際の画面の見本」。操作はできない（inert）。名前・日付・数字はサンプル。
// ②は、本物のチェックリスト部品を、サンプルの進み具合で表示している（条件の中身は、実際の一覧）。
const TARGET: QualificationTarget = {
  id: "sample", user_id: "sample", name: "認定理学療法士（脳卒中）", required_total: 0, renewal_years: 5,
  cycle_start: "2026-04-01", created_at: "2026-04-01T00:00:00Z", unit: "count", count_categories: [],
  kind: "certified", field: "脳卒中", mode: "acquire",
  checklist: { pre: true, shitei: 12, rinsho: 8 },
};

const RECORDS = [
  { title: "脳卒中リハビリの研修会", category: "training", on: "2026-09-14" },
  { title: "症例発表（歩行練習の工夫）", category: "case_presentation", on: "2026-07-02" },
  { title: "日本理学療法学術研修大会", category: "conference", on: "2026-06-06" },
] as const;

// maxHeight: 長い見本は、この高さで切って、下をうすく消す（見本の全部は、登録後の画面で見られる）
function Frame({ caption, children, maxHeight }: { caption: string; children: React.ReactNode; maxHeight?: number }) {
  return (
    <figure className="mx-auto w-full max-w-sm">
      <div inert aria-hidden="true" className="pointer-events-none relative select-none overflow-hidden rounded-3xl border border-gray-200 bg-white p-3 shadow-md" style={maxHeight ? { maxHeight } : undefined}>
        {children}
        {maxHeight && <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-white via-white/90 to-transparent" />}
      </div>
      <figcaption className="mt-1.5 text-center text-[11px] leading-4 text-gray-500">{caption}</figcaption>
    </figure>
  );
}

const optionClass = (on: boolean) => `rounded-xl border px-3 py-2 text-sm ${on ? "border-black bg-gray-50" : "border-gray-200"}`;

// ① 資格を選ぶ（「目標を追加」の入力欄と同じ並び）
export function PickPreview() {
  return (
    <Frame caption="画面の見本（選んだ状態の例）">
      <div className="space-y-3 text-gray-900">
        <div>
          <p className="text-xs text-gray-500">職種</p>
          <div className="mt-1 flex flex-wrap gap-2">
            {(["pt", "ot", "st"] as Profession[]).map((p) => <span key={p} className={chipClass(p === "pt")}>{PROFESSION_LABEL[p]}</span>)}
          </div>
        </div>
        <div>
          <p className="text-xs text-gray-500">資格の種類</p>
          <div className="mt-1 grid grid-cols-2 gap-2">
            {PROFESSION_KINDS.pt.map((k) => <span key={k} className={optionClass(k === "certified")}>{k === "certified" ? "◉" : "○"} {KIND_LABEL[k]}</span>)}
            <span className={optionClass(false)}>○ その他（自分で設定）</span>
          </div>
        </div>
        <div>
          <p className="text-xs text-gray-500">分野</p>
          <p className="mt-1 rounded-xl border bg-white px-4 py-2.5 text-sm">脳卒中 <span aria-hidden="true" className="float-right text-gray-400">▾</span></p>
        </div>
        <div>
          <p className="text-xs text-gray-500">目的</p>
          <div className="mt-1 grid grid-cols-2 gap-2">
            <span className={optionClass(true)}>◉ {MODE_LABEL.acquire}</span>
            <span className={optionClass(false)}>○ {MODE_LABEL.renew}</span>
          </div>
        </div>
      </div>
    </Frame>
  );
}

// ② 条件のチェックリスト（本物の部品）
export function ChecklistPreview() {
  return (
    <Frame caption="画面の見本（一部だけ表示。進み具合はサンプルです）" maxHeight={460}>
      <QualificationCard target={TARGET} achievements={[]} onEdit={() => {}} onDelete={() => {}} onChanged={() => {}} recordHref={() => "#"} defaultListOpen />
    </Frame>
  );
}

// ③ 研修・発表の記録（「これまでの記録」と同じ並び）
export function RecordPreview() {
  return (
    <Frame caption="画面の見本（名前・日付はサンプルです）">
      <h3 className="text-base font-bold text-gray-900">これまでの記録（{RECORDS.length}件）</h3>
      <ul className="mt-2 divide-y divide-gray-100">
        {RECORDS.map((a) => (
          <li key={a.title} className="flex items-start justify-between gap-3 py-2">
            <span className="min-w-0 text-sm text-gray-900">
              {a.title}
              <span className="block text-xs text-gray-500">{ACHIEVEMENT_CATEGORY_LABEL[a.category]} ・ {a.on}</span>
            </span>
            <span aria-hidden="true" className="shrink-0 px-2 text-gray-400">×</span>
          </li>
        ))}
      </ul>
    </Frame>
  );
}
