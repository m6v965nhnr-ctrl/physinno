// ランキングの色。順位は、金・銀・銅の金属の光沢（定義は globals.css の .medal / .rank-row）。項目は、落ち着いた濃い色の細い線だけ
// （Tailwindは、クラス名を丸ごと書かないと効かない）
export const RANK_BADGE = ["medal medal-1", "medal medal-2", "medal medal-3"];
export const RANK_ROW = ["rank-row-1", "rank-row-2", "rank-row-3"];

// 項目の線の色（金・銀・銅と紛らわしい黄・橙・灰は、使わない）。並びは、総合 → 各項目
export const ITEM_ACCENT = [
  { top: "border-t-teal-700" },
  { top: "border-t-emerald-800" },
  { top: "border-t-sky-800" },
  { top: "border-t-violet-800" },
  { top: "border-t-indigo-800" },
  { top: "border-t-cyan-800" },
  { top: "border-t-pink-800" },
  { top: "border-t-fuchsia-900" },
  { top: "border-t-rose-800" },
];
