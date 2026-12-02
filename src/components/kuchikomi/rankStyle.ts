// ランキングの色。順位は金・銀・銅、項目は項目ごとに違う色（Tailwindは、クラス名を丸ごと書かないと効かない）
export const RANK_BADGE = ["bg-amber-300 text-gray-900", "bg-slate-300 text-gray-900", "bg-orange-300 text-gray-900"];
export const RANK_ROW = ["bg-amber-50", "bg-slate-50", "bg-orange-50"];

// 項目の色（金・銀・銅と紛らわしい黄・橙・灰は、使わない）。並びは、総合 → 各項目
export const ITEM_ACCENT = [
  { top: "border-t-teal-500", head: "bg-teal-50 text-teal-900" },
  { top: "border-t-emerald-500", head: "bg-emerald-50 text-emerald-900" },
  { top: "border-t-sky-500", head: "bg-sky-50 text-sky-900" },
  { top: "border-t-violet-500", head: "bg-violet-50 text-violet-900" },
  { top: "border-t-indigo-500", head: "bg-indigo-50 text-indigo-900" },
  { top: "border-t-cyan-500", head: "bg-cyan-50 text-cyan-900" },
  { top: "border-t-pink-500", head: "bg-pink-50 text-pink-900" },
  { top: "border-t-fuchsia-500", head: "bg-fuchsia-50 text-fuchsia-900" },
  { top: "border-t-rose-500", head: "bg-rose-50 text-rose-900" },
];
