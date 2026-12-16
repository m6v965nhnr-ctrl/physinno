// 口コミの追加の項目（施設の種類ごとの項目・リハ職の数字）と、比較・ランキングの読み込み。
// 項目の名前と施設の分け方は、DB（20261224_review_items_compare_ranking.sql の review_type_scores_ok / facility_group）と揃える
import { supabase } from "@/lib/supabase";

export type FacilityGroup = "hospital" | "clinic" | "care" | "home" | "child";

export const FACILITY_GROUP_LABEL: Record<FacilityGroup, string> = {
  hospital: "病院",
  clinic: "クリニック",
  care: "介護・高齢者施設",
  home: "訪問・在宅",
  child: "小児・障害福祉",
};

// 施設の種類ごとの項目。「働いていて毎日効くこと」と「入ってみないと分からないこと」を6つずつ（共通の8項目とは重ねない）。
// どれも、点数が高いほど良い言い方にする（ランキングで並べるため）。同じ名前の項目は、種類をまたいで同じ言葉を使う。
// 足すときは、DBの review_type_scores_ok の名前の一覧も直す
const ITEM = {
  case_variety: { label: "症例の幅・積める経験" },
  teamwork: { label: "多職種との連携" },
  quota_ease: { label: "単位ノルマの無理のなさ" },
  backup: { label: "困ったときの相談しやすさ" },
  study_support: { label: "勉強会・学会・資格の支援" },
  career_path: { label: "昇進・キャリアの見通し" },
  time_per_patient: { label: "1人にかけられる時間" },
  skill_up: { label: "技術を学ぶ機会" },
  doctor_relation: { label: "医師との相談しやすさ" },
  shift_fit: { label: "勤務の時間帯の働きやすさ", hint: "昼休みの長さ・終業の時刻・土曜の勤務など" },
  other_duty: { label: "リハ以外の仕事の少なさ", hint: "受付・掃除・送迎・介助・保育などの兼務" },
  management: { label: "経営の方針への納得感" },
  care_teamwork: { label: "介護・看護との連携" },
  discretion: { label: "リハ職の意見の通りやすさ" },
  paperwork: { label: "書類・会議の無理のなさ" },
  user_life: { label: "利用者の生活を支える手応え" },
  travel_load: { label: "訪問件数・移動の無理のなさ" },
  ride_along: { label: "独り立ちまでの支え", hint: "同行訪問の回数・引き継ぎなど" },
  oncall: { label: "緊急対応・当番の負担の少なさ" },
  pay_fairness: { label: "件数と給与の評価の納得感", hint: "インセンティブ・キャンセル時の扱いなど" },
  travel_support: { label: "移動の手段・経費の支え", hint: "車や自転車・雨の日・駐車場・交通費など" },
  child_time: { label: "子ども・利用者と向き合う時間" },
  family_support: { label: "家族支援・関係機関との連携" },
  specialty: { label: "リハの専門性を活かせる" },
  body_load: { label: "体の負担の少なさ" },
} satisfies Record<string, { label: string; hint?: string }>;

const GROUP_ITEMS: Record<FacilityGroup, (keyof typeof ITEM)[]> = {
  hospital: ["quota_ease", "case_variety", "backup", "teamwork", "study_support", "career_path"],
  clinic: ["time_per_patient", "skill_up", "doctor_relation", "shift_fit", "other_duty", "management"],
  care: ["discretion", "care_teamwork", "other_duty", "backup", "paperwork", "user_life"],
  home: ["travel_load", "backup", "ride_along", "oncall", "pay_fairness", "travel_support"],
  child: ["specialty", "child_time", "family_support", "other_duty", "backup", "body_load"],
};

export type TypeItem = { key: string; label: string; hint?: string };
export const TYPE_ITEMS = Object.fromEntries(
  Object.entries(GROUP_ITEMS).map(([group, keys]) => [group, keys.map((key): TypeItem => ({ key, ...ITEM[key] }))]),
) as Record<FacilityGroup, TypeItem[]>;

export function facilityGroup(category?: string | null, type?: string | null): FacilityGroup | null {
  if (category === "病院・医療機関") return type === "クリニック・診療所" ? "clinic" : "hospital";
  if (category === "介護・高齢者福祉施設") return "care";
  if (category === "訪問・在宅分野") return "home";
  if (category === "小児・障害福祉分野") return "child";
  return null;
}

export const UNIT_BANDS: { value: number; label: string }[] = [
  { value: 1, label: "12単位以下" },
  { value: 2, label: "13〜15単位" },
  { value: 3, label: "16〜18単位" },
  { value: 4, label: "19〜21単位" },
  { value: 5, label: "22単位以上" },
];

export const RECORD_TIMINGS: { value: number; label: string }[] = [
  { value: 1, label: "ほぼ時間内" },
  { value: 2, label: "時々時間外" },
  { value: 3, label: "時間外が多い" },
];

export const unitLabel = (v?: number | null) => UNIT_BANDS.find((x) => x.value === v)?.label ?? null;
export const recordLabel = (v?: number | null) => RECORD_TIMINGS.find((x) => x.value === v)?.label ?? null;

export type ReviewExtras = {
  review_id: string;
  recommend: number | null;
  daily_units_band: number | null;
  record_timing: number | null;
  type_scores: Record<string, number>;
  monthly_income: number | null;
  bonus_amount: number | null;
  tenure_start_year: number | null;
  tenure_end_year: number | null;
  recommend_tags: string[];
  age_mix_tags: string[];
};

// 「どんな人におすすめか」の複数選択（任意）
export const RECOMMEND_TAGS = ["仕事内容重視", "給与重視", "ワークライフバランス重視", "安定重視", "人間関係重視", "成長・スキルアップ重視"] as const;

// 「この職場でよく見る年代」の複数選択（任意）。子育て世代（30〜40代）が少ない職場が分かるように、専用の選択肢も用意
export const AGE_MIX_TAGS = ["20代が多い", "30代が多い", "40代が多い", "50代以上が多い", "幅広い年齢層", "子育て世代（30〜40代）が少ないと感じる"] as const;

export type AgeMixCount = { tag: string; n: number };
export async function getAgeMixSummary(hospitalId: string): Promise<AgeMixCount[]> {
  const { data } = await supabase.rpc("get_hospital_age_mix_summary", { p_hospital: hospitalId });
  return ((data ?? []) as AgeMixCount[]).map((r) => ({ ...r, n: Number(r.n) }));
}

export type RehabCount = { kind: "units" | "record"; value: number; n: number };
export async function getRehabSummary(hospitalId: string): Promise<RehabCount[]> {
  const { data } = await supabase.rpc("get_hospital_rehab_summary", { p_hospital: hospitalId });
  return ((data ?? []) as RehabCount[]).map((r) => ({ ...r, n: Number(r.n) }));
}

export type GroupScore = { grp: "all" | "pt" | "ot" | "st"; item: string; n: number; avg_score: number };
export async function getScoresByProfession(hospitalId: string): Promise<GroupScore[]> {
  const { data } = await supabase.rpc("get_hospital_scores_by_profession", { p_hospital: hospitalId });
  return ((data ?? []) as GroupScore[]).map((r) => ({ ...r, n: Number(r.n), avg_score: Number(r.avg_score) }));
}

export type RankingRow = { id: string; name: string; prefecture: string | null; city: string | null; facility_type: string | null; review_count: number; avg_score: number };
export async function listReviewRanking(item: string, profession: string | null, group: FacilityGroup | null): Promise<RankingRow[] | null> {
  const { data, error } = await supabase.rpc("list_review_ranking", { p_item: item, p_profession: profession, p_group: group });
  if (error) return null;
  return ((data ?? []) as RankingRow[]).map((r) => ({ ...r, review_count: Number(r.review_count), avg_score: Number(r.avg_score) }));
}
