"use client";

// 口コミの入力欄。アプリの職場ページと「リハ職の本音」の投稿画面で、同じものを使う
import { useState } from "react";
import {
  AGE_BANDS,
  AXIS_NOTE_PREFIX,
  EMPLOYMENT_TYPES,
  GENDER_HINT,
  MIN_TOPIC_CHARS,
  REVIEW_AXES,
  REVIEW_SCORE_KEYS,
  REVIEW_SCORE_LABEL,
  REVIEW_TOPICS,
  type ReviewAxis,
  type ReviewExtra,
} from "@/lib/hospitals";
import { FACILITY_GROUP_LABEL, RECOMMEND_TAGS, RECORD_TIMINGS, TYPE_ITEMS, UNIT_BANDS, type FacilityGroup } from "@/lib/reviewItems";

type Texts = { annual_income: string; monthly_overtime_hours: string; annual_holidays: string; monthly_income: string; bonus_amount: string };

// 在籍の開始年・終了年の選択肢（1990年〜今年）。新しい年が上
const CURRENT_YEAR = new Date().getFullYear();
const TENURE_YEARS = Array.from({ length: CURRENT_YEAR - 1990 + 1 }, (_, i) => CURRENT_YEAR - i);

export type ReviewFieldsProps = {
  group: FacilityGroup | null; // 施設の種類（種類ごとの項目を出す）
  scores: Record<ReviewAxis, number>;
  setScores: React.Dispatch<React.SetStateAction<Record<ReviewAxis, number>>>;
  overallScore: number;
  setOverallScore: (n: number) => void;
  extra: ReviewExtra;
  setExtra: React.Dispatch<React.SetStateAction<ReviewExtra>>;
  extraText: Texts;
  setExtraText: React.Dispatch<React.SetStateAction<Texts>>;
  comment: string;
  setComment: (s: string) => void;
  isAnonymous: boolean;
  setIsAnonymous: (b: boolean) => void;
  topicInputs: Record<string, string>;
  setTopicInputs: React.Dispatch<React.SetStateAction<Record<string, string>>>;
};

const NUMBERS = [
  ["annual_income", "年収（万円）", "例：450", 100, 3000, false],
  ["monthly_income", "月額（万円）", "例：28", 5, 300, false],
  ["bonus_amount", "ボーナス（年間・万円）", "例：80", 0, 500, false],
  ["monthly_overtime_hours", "月の残業（時間）", "例：10", 0, 300, false],
  ["annual_holidays", "年間休日（日）", "例：120", 50, 200, false],
] as const;

const filled = (inputs: Record<string, string>) => REVIEW_TOPICS.filter((t) => (inputs[t.key] ?? "").trim().length >= MIN_TOPIC_CHARS).length;

// 点数のバー（必須）: 6項目＋男女平等＋人に紹介できる＋総合点。動かしていないもの（0・null）が「未選択」
export const BAR_TOTAL = REVIEW_AXES.length + 3;
export function barsMissing(scores: Record<ReviewAxis, number>, overallScore: number, extra: ReviewExtra): string[] {
  const miss: string[] = REVIEW_AXES.filter((k) => !(scores[k] >= 1)).map((k) => REVIEW_SCORE_LABEL[k]);
  if (extra.women_friendly == null) miss.push(REVIEW_SCORE_LABEL.women_friendly);
  if (extra.recommend == null) miss.push(REVIEW_SCORE_LABEL.recommend);
  if (!(overallScore >= 1)) miss.push("総合点");
  return miss;
}

// バー以外の項目（年齢・年収・残業・年間休日・単位数・記録・雇用形態・種類ごとの項目・全体の感想・ひとこと）が、1つでも書いてあるか
export function hasOtherItems(extra: ReviewExtra, extraText: Texts, topicInputs: Record<string, string>, comment: string): boolean {
  return (
    extra.age_band != null ||
    Object.values(extraText).some((v) => v.trim() !== "") ||
    extra.daily_units_band != null ||
    extra.record_timing != null ||
    extra.employment_type != null ||
    extra.tenure_start_year != null ||
    extra.tenure_end_year != null ||
    (extra.recommend_tags ?? []).length > 0 ||
    Object.keys(extra.type_scores ?? {}).length > 0 ||
    comment.trim() !== "" ||
    Object.values(topicInputs).some((v) => v.trim() !== "")
  );
}

// 投稿の前の確認。足りないものがあれば、その説明を返す
//  - 点数のバーは、全部、必須。それ以外の項目は、どれか1つ以上
export function validateReview(
  extra: ReviewExtra,
  extraText: Texts,
  topicInputs: Record<string, string>,
  bars: { scores: Record<ReviewAxis, number>; overallScore: number; comment: string },
): { error: string } | { error: null; extra: ReviewExtra } {
  const miss = barsMissing(bars.scores, bars.overallScore, extra);
  if (miss.length > 0) return { error: `点数のバーを、あと${miss.length}つ選んでください（${miss.slice(0, 3).join("・")}${miss.length > 3 ? " など" : ""}）` };
  if (extra.tenure_start_year != null && extra.tenure_end_year != null && extra.tenure_end_year < extra.tenure_start_year) {
    return { error: "在籍の終了年は、開始年より後にしてください" };
  }
  const parsed: Record<string, number | null> = {};
  for (const [k, label, , lo, hi] of NUMBERS) {
    const raw = extraText[k].trim();
    if (raw === "") {
      parsed[k] = null;
      continue;
    }
    const n = Math.round(Number(raw));
    if (!Number.isFinite(n) || n < lo || n > hi) return { error: `${label}は ${lo}〜${hi} の数字で入れてください` };
    parsed[k] = n;
  }
  // 短すぎるコメントは保存できないので、先に止める（保存の途中で失敗させない）
  const short = Object.entries(topicInputs).find(([, v]) => v.trim() !== "" && v.trim().length < MIN_TOPIC_CHARS);
  if (short) {
    const name = short[0].startsWith(AXIS_NOTE_PREFIX) ? "各点数の一言" : `「${short[0]}」`;
    return { error: `${name}は、${MIN_TOPIC_CHARS}文字以上で書くか、空にしてください` };
  }
  if (!hasOtherItems(extra, extraText, topicInputs, bars.comment)) return { error: "点数のバーのほかに、年齢・年収・ひとことなど、どれか1つ以上を書いてください" };
  return { error: null, extra: { ...extra, ...parsed, women_friendly: extra.women_friendly ?? 5, recommend: extra.recommend ?? 5 } };
}

const LINE = "w-full rounded-lg border border-gray-200 bg-white px-3 py-1 text-sm leading-5 outline-none focus:border-gray-400";

export default function ReviewFields(p: ReviewFieldsProps) {
  const done = filled(p.topicInputs);
  // 10項目の欄を全部並べると縦に長いので、選んだ項目の欄だけを開く（書いてある項目は、いつも開く）
  const [opened, setOpened] = useState<string[]>([]);
  const isOpen = (key: string) => opened.includes(key) || !!(p.topicInputs[key] ?? "");
  const missing = barsMissing(p.scores, p.overallScore, p.extra);
  const others = hasOtherItems(p.extra, p.extraText, p.topicInputs, p.comment);
  return (
    <>
      <p className="text-xs leading-5 text-gray-600">
        点数のバー（{BAR_TOTAL}つ）は、すべて必須です。そのほかの項目は、年齢・年収・ひとことなど、<b>どれか1つ以上</b>書いてください。
        <span role="status" className="ml-1.5 whitespace-nowrap font-semibold">
          <span className={missing.length === 0 ? "text-gray-500" : "text-red-600"}>点数 {BAR_TOTAL - missing.length} / {BAR_TOTAL}</span>
          <span className={`ml-2 ${others ? "text-gray-500" : "text-red-600"}`}>そのほか {others ? "OK" : "あと1つ"}</span>
        </span>
      </p>
      <div className="space-y-1.5">
        {REVIEW_SCORE_KEYS.map((key) => {
          const fromExtra = key === "women_friendly" || key === "recommend"; // この2つは extra に入れる
          const raw = fromExtra ? (p.extra[key] ?? 0) : p.scores[key];
          const unset = !(raw >= 1); // まだ動かしていない（必須）。つまみは5の位置に、薄く出す
          const value = unset ? 5 : raw;
          const choose = (n: number) => {
            if (key === "women_friendly" || key === "recommend") p.setExtra((x) => ({ ...x, [key]: n }));
            else p.setScores((x) => ({ ...x, [key]: n }));
          };
          const label = REVIEW_SCORE_LABEL[key];
          const note = AXIS_NOTE_PREFIX + key;
          return (
            <div key={key}>
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span className="text-gray-800">
                  {label}
                  {key === "women_friendly" && <span className="ml-1.5 text-[11px] text-gray-500">{GENDER_HINT}</span>}
                </span>
                <span className="shrink-0 font-semibold text-gray-900">{unset ? <span className="text-xs font-normal text-red-600">未選択（必須）</span> : `${value} / 10`}</span>
              </div>
              <input
                type="range"
                min={1}
                max={10}
                value={value}
                aria-label={`${label}${unset ? "（必須・未選択）" : ""}`}
                className={`block w-full ${unset ? "opacity-40" : ""}`}
                onChange={(e) => choose(Number(e.target.value))}
                onPointerUp={(e) => choose(Number(e.currentTarget.value))} // 動かさずに、5の位置をタップして選べるように
              />
              <input aria-label={`${label}の一言（任意）`} maxLength={200} placeholder="一言（任意）" value={p.topicInputs[note] ?? ""} onChange={(e) => p.setTopicInputs((x) => ({ ...x, [note]: e.target.value }))} className={LINE} />
            </div>
          );
        })}
      </div>

      {p.group && (
        <details className="group border-t border-gray-200 pt-2">
          {/* 全部並べると縦に長いので、押すと開く */}
          <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-2 rounded-lg border border-gray-300 bg-white px-3 text-sm font-semibold text-gray-900 [&::-webkit-details-marker]:hidden">
            <span>{FACILITY_GROUP_LABEL[p.group]}ならではの項目<span className="ml-1.5 text-[11px] font-normal text-gray-500">任意</span></span>
            <span className="flex shrink-0 items-center gap-2 text-xs font-normal text-gray-600">
              {TYPE_ITEMS[p.group].filter((t) => p.extra.type_scores?.[t.key] != null).length} / {TYPE_ITEMS[p.group].length}
              <span aria-hidden="true" className="transition group-open:rotate-180">▼</span>
            </span>
          </summary>
          <div className="mt-1.5 space-y-1.5">
          <p className="text-[11px] leading-4 text-gray-500">分かる項目だけで大丈夫です。動かすと点が付きます。</p>
          {TYPE_ITEMS[p.group].map(({ key, label, hint }) => {
            const value = p.extra.type_scores?.[key];
            const set = (n: number | null) =>
              p.setExtra((x) => {
                const next = { ...x.type_scores };
                if (n === null) delete next[key];
                else next[key] = n;
                return { ...x, type_scores: next };
              });
            return (
              <div key={key}>
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="text-gray-800">{label}{hint && <span className="block text-[11px] leading-4 text-gray-500">{hint}</span>}</span>
                  {value == null ? (
                    <span className="shrink-0 text-xs text-gray-400">未回答</span>
                  ) : (
                    <span className="shrink-0">
                      <button type="button" onClick={() => set(null)} className="mr-2 text-[11px] text-gray-500 underline">答えない</button>
                      <span className="font-semibold text-gray-900">{value} / 10</span>
                    </span>
                  )}
                </div>
                <input type="range" min={1} max={10} value={value ?? 5} aria-label={`${label}（任意）`} className={`block w-full ${value == null ? "opacity-40" : ""}`} onChange={(e) => set(Number(e.target.value))} onPointerUp={(e) => set(Number(e.currentTarget.value))} />
              </div>
            );
          })}
          </div>
        </details>
      )}

      <div className="border-t border-gray-200 pt-2">
        <div className="flex items-baseline justify-between text-sm">
          <span className="font-semibold text-gray-900">総合点</span>
          <span className="font-semibold text-gray-900">{p.overallScore >= 1 ? `${p.overallScore} / 10` : <span className="text-xs font-normal text-red-600">未選択（必須）</span>}</span>
        </div>
        <input type="range" min={1} max={10} value={p.overallScore >= 1 ? p.overallScore : 5} onChange={(e) => p.setOverallScore(Number(e.target.value))} onPointerUp={(e) => p.setOverallScore(Number(e.currentTarget.value))} className={`w-full ${p.overallScore >= 1 ? "" : "opacity-40"}`} aria-label={p.overallScore >= 1 ? "総合点" : "総合点（必須・未選択）"} />
        <input aria-label="全体の感想（任意）" value={p.comment} onChange={(e) => p.setComment(e.target.value)} placeholder="全体の感想（任意）" className={LINE} />
      </div>

      <div className="border-t border-gray-200 pt-2">
        <p className="text-sm font-semibold text-gray-900">どんな人におすすめか<span className="ml-1.5 text-[11px] font-normal text-gray-500">任意・複数選択可</span></p>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {RECOMMEND_TAGS.map((tag) => {
            const on = (p.extra.recommend_tags ?? []).includes(tag);
            return (
              <button
                key={tag}
                type="button"
                aria-pressed={on}
                onClick={() => p.setExtra((x) => ({ ...x, recommend_tags: on ? (x.recommend_tags ?? []).filter((t) => t !== tag) : [...(x.recommend_tags ?? []), tag] }))}
                className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${on ? "border-transparent bg-relight-gradient" : "border-gray-300 bg-white text-gray-800"}`}
              >
                {on ? "" : "＋ "}{tag}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-1.5 border-t border-gray-200 pt-2">
        <select aria-label="年齢（任意）" value={p.extra.age_band ?? ""} onChange={(e) => p.setExtra((x) => ({ ...x, age_band: e.target.value ? Number(e.target.value) : null }))} className={LINE}>
          <option value="">年齢（任意）：選んでください</option>
          {AGE_BANDS.map((b) => (
            <option key={b.value} value={b.value}>年齢：{b.label}</option>
          ))}
        </select>
        <div className="grid grid-cols-2 gap-1.5">
          <select aria-label="在籍 開始年（任意）" value={p.extra.tenure_start_year ?? ""} onChange={(e) => p.setExtra((x) => ({ ...x, tenure_start_year: e.target.value ? Number(e.target.value) : null }))} className={`${LINE} min-w-0`}>
            <option value="">在籍開始（任意）</option>
            {TENURE_YEARS.map((y) => (
              <option key={y} value={y}>{y}年〜</option>
            ))}
          </select>
          <select aria-label="在籍 終了年（任意・空は在籍中）" value={p.extra.tenure_end_year ?? ""} onChange={(e) => p.setExtra((x) => ({ ...x, tenure_end_year: e.target.value ? Number(e.target.value) : null }))} className={`${LINE} min-w-0`}>
            <option value="">在籍終了（空欄＝在籍中）</option>
            {TENURE_YEARS.map((y) => (
              <option key={y} value={y}>〜{y}年</option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-2 items-end gap-1.5">
          {NUMBERS.map(([k, label, ph, lo, hi, required]) => (
            <label key={k} className="block min-w-0">
              <span className="block text-[11px] leading-4 text-gray-600">{label}<br /><span className={required ? "text-red-600" : "text-gray-400"}>{required ? "必須" : "任意"}</span></span>
              <input aria-label={`${label}${required ? "（必須）" : "（任意）"}`} inputMode="numeric" placeholder={ph} title={`${lo}〜${hi}`} value={p.extraText[k]} onChange={(e) => p.setExtraText((x) => ({ ...x, [k]: e.target.value }))} className={LINE} />
            </label>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {([["daily_units_band", "1日の単位数", "単位数", UNIT_BANDS], ["record_timing", "記録を書く時間", "記録", RECORD_TIMINGS]] as const).map(([k, label, short, options]) => (
            <select key={k} aria-label={`${label}（任意）`} value={p.extra[k] ?? ""} onChange={(e) => p.setExtra((x) => ({ ...x, [k]: e.target.value ? Number(e.target.value) : null }))} className={`${LINE} min-w-0`}>
              <option value="">{short}（任意）</option>
              {options.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          ))}
        </div>
        <select aria-label="雇用形態（任意）" value={p.extra.employment_type ?? ""} onChange={(e) => p.setExtra((x) => ({ ...x, employment_type: e.target.value || null }))} className={LINE}>
          <option value="">雇用形態（任意）：答えない</option>
          {EMPLOYMENT_TYPES.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
        <p className="text-[11px] leading-4 text-gray-500">年齢と1件ごとの年収は、ほかの人には見えません。年収は、平均などの集計にして表示します。</p>
      </div>

      <div className="border-t border-gray-200 pt-2">
        <p className="text-sm font-semibold text-gray-900">
          項目ごとに書く（任意）
          <span role="status" className="ml-2 text-xs text-gray-500">{done}項目</span>
        </p>
        <p className="text-[11px] leading-4 text-gray-500">書きやすい項目を押して、1項目{MIN_TOPIC_CHARS}文字以上で。1つ書くだけでも、とても参考になります。個人名や患者さんの情報は書かないでください。</p>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {REVIEW_TOPICS.map((t) => (
            <button key={t.key} type="button" aria-pressed={isOpen(t.key)} onClick={() => setOpened((o) => (o.includes(t.key) ? o.filter((k) => k !== t.key) : [...o, t.key]))} className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${isOpen(t.key) ? "border-transparent bg-relight-gradient" : "border-gray-300 bg-white text-gray-800"}`}>
              {isOpen(t.key) ? "" : "＋ "}{t.key}
            </button>
          ))}
        </div>
        <div className="mt-1.5 space-y-1.5">
          {REVIEW_TOPICS.filter((t) => isOpen(t.key)).map((t) => (
            <label key={t.key} className="block">
              <span className="text-xs font-semibold text-gray-700">{t.key}</span>
              <textarea aria-label={t.key} rows={2} maxLength={1000} placeholder={t.hint} value={p.topicInputs[t.key] ?? ""} onChange={(e) => p.setTopicInputs((x) => ({ ...x, [t.key]: e.target.value }))} onFocus={() => setOpened((o) => (o.includes(t.key) ? o : [...o, t.key]))} className={`${LINE} block [field-sizing:content]`} />
            </label>
          ))}
        </div>
      </div>

      <label className="flex items-center gap-2 px-1 text-xs text-gray-600">
        <input type="checkbox" checked={p.isAnonymous} onChange={(e) => p.setIsAnonymous(e.target.checked)} />
        匿名で投稿する
      </label>
      <label className="flex items-start gap-2 px-1 text-xs leading-5 text-gray-600">
        <input type="checkbox" checked={p.extra.hide_profession} onChange={(e) => p.setExtra((x) => ({ ...x, hide_profession: e.target.checked }))} className="mt-1" />
        <span>
          職種を隠して投稿する
          <span className="block text-[11px] leading-4 text-gray-500">人数が少ない職場では、職種で誰か分かることがあります。チェックすると、口コミにPT・OT・STが出ません。</span>
        </span>
      </label>
    </>
  );
}
