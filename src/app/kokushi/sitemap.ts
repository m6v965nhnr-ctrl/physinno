import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { supabasePublic } from "@/lib/supabasePublic";
import { questionPath } from "@/lib/kokushi";
import { guideSlug, listGuidePages, PROFS } from "@/lib/kokushiGuide";

// 国家試験の過去問（回ごとの一覧と、1問ずつのページ。第41回以降で約4,000URL）。
// ルートの sitemap.ts に入れていたときは、DBの読み込みに失敗しても空のまま公開されて気づけなかったため、
// 別のサイトマップに分け、失敗したらやり直し、それでも失敗したらエラーにして、前の正常な版を残す。
export const revalidate = 86400;

const FIRST_EXAM = 41; // 古い回はサイトマップに載せない（サーバー負荷を抑える）。個別ページは検索や内部リンクからは開ける

async function rpcWithRetry<T>(fn: string, args?: Record<string, unknown>): Promise<T[]> {
  let lastError = "";
  for (let attempt = 1; attempt <= 3; attempt++) {
    const { data, error } = await supabasePublic.rpc(fn, args);
    if (!error && Array.isArray(data)) return data as T[];
    lastError = error?.message ?? "no data";
    await new Promise((r) => setTimeout(r, attempt * 500));
  }
  throw new Error(`kokushi sitemap: ${fn} failed: ${lastError}`);
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const exams = (await rpcWithRetry<{ exam_no: number }>("quiz_public_exams"))
    .map((e) => Number(e.exam_no))
    .filter((n) => n >= FIRST_EXAM && n < 9000); // 9000番台はAI作成の問題（公開しない）

  const entries: MetadataRoute.Sitemap = []; // /kokushi（一覧）は、ルートの sitemap.ts にある
  // 1回ずつ順番に読む（同時に20本投げると、ほかのページの再生成と重なって遅くなるため）
  for (const examNo of exams) {
    const list = await rpcWithRetry<{ session: "am" | "pm"; no: number; excluded: boolean }>("quiz_public_list", { p_exam: examNo });
    entries.push({ url: `${SITE_URL}/kokushi/${examNo}`, lastModified: now, changeFrequency: "yearly", priority: 0.8 });
    for (const q of list) {
      if (q.excluded) continue; // 欠番・除外の問題は404になるため載せない
      entries.push({ url: `${SITE_URL}${questionPath(examNo, q.session, q.no)}`, lastModified: now, changeFrequency: "yearly", priority: 0.6 });
    }
  }
  // 解説ページ（1ページ5問。確認が済んだページだけ）
  for (const prof of PROFS) {
    const pages = listGuidePages(prof);
    if (pages.length === 0) continue;
    entries.push({ url: `${SITE_URL}/kokushi/${prof}`, lastModified: now, changeFrequency: "weekly", priority: 0.8 });
    for (const p of pages) entries.push({ url: `${SITE_URL}/kokushi/${prof}/${guideSlug(p)}`, lastModified: new Date(p.checked_on), changeFrequency: "yearly", priority: 0.7 });
  }
  return entries;
}
