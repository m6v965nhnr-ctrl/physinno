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

// どれも、点数が高いほど良い言い方にする（ランキングで並べるため）
export const TYPE_ITEMS: Record<FacilityGroup, { key: string; label: string }[]> = {
  hospital: [{ key: "case_variety", label: "症例の幅" }, { key: "teamwork", label: "多職種との連携" }],
  clinic: [{ key: "time_per_patient", label: "1人にかけられる時間" }, { key: "skill_up", label: "技術を学ぶ機会" }],
  care: [{ key: "care_teamwork", label: "介護・看護との連携" }, { key: "discretion", label: "リハ職の意見の通りやすさ" }],
  home: [{ key: "travel_load", label: "訪問件数・移動の無理のなさ" }, { key: "backup", label: "困ったときの相談しやすさ" }],
  child: [{ key: "child_time", label: "子ども・利用者と向き合う時間" }, { key: "family_support", label: "家族支援・関係機関との連携" }],
};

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
};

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
