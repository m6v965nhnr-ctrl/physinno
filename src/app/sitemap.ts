import { NINTEI_GUIDES } from "@/lib/ninteiGuides";
import { PREFER_KUCHIKOMI } from "@/lib/canonicalPilot";
import { PREFECTURES } from "@/lib/prefectures";
import { FACILITY_AREA_TYPES } from "@/lib/hospitalAreas";
import { CERT_FIELDS } from "@/content/certifiedFields";
import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { supabasePublic } from "@/lib/supabasePublic";
import { COLUMNS } from "@/lib/columns";
import { MUSCLES } from "@/content/muscles/data";
import { DISEASES } from "@/content/diseases/generated";
import { TESTS } from "@/content/tests/generated";
import { ORGANS } from "@/content/organs/generated";
import { BONES } from "@/content/muscles/bones";
import { MUSCLE_COLUMNS } from "@/content/muscles/columnsMuscles";
import { BONE_COLUMNS } from "@/content/muscles/columnsBones";
import { PT_UNIVERSITIES } from "@/content/schools/pt-universities";
import { PAPER_TOPICS } from "@/content/paperTopics";
import { getPublicExams, getPublicList, questionPath } from "@/lib/kokushi";

// 認定ナビ（資格チェックリスト）の更新日。「毎回いま」にすると検索エンジンに信用されないので、中身を直したら、この日付を変える
const NINTEI_TOP_UPDATED = "2026-12-02"; // 改名・使い方と画面の見本を足した日
const NINTEI_GUIDES_UPDATED = "2026-11-30"; // 条件を協会の公開資料で確認した日（ガイドの確認日）

// 1時間ごとに再生成する（新しく登録されたPTのプロフィールもそのうち反映される）
export const revalidate = 3600;

const MAX_PROFILES = 5000;
const MAX_HOSPITALS = 20000;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const staticEntries: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/pts`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/register`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/columns`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${SITE_URL}/kokushi`, lastModified: now, changeFrequency: "monthly", priority: 0.9 },
    { url: `${SITE_URL}/evidence-levels`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/for-pt`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/for-students`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/for-general`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE_URL}/teachers`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE_URL}/for-org`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE_URL}/nintei`, lastModified: NINTEI_TOP_UPDATED, changeFrequency: "monthly", priority: 0.8 },
    ...NINTEI_GUIDES.map((g) => ({ url: `${SITE_URL}/nintei/guide/${g.slug}`, lastModified: g.modified ?? NINTEI_GUIDES_UPDATED, changeFrequency: "monthly" as const, priority: 0.8 })),
    { url: `${SITE_URL}/paper-search`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/paper-search/topics`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    ...PAPER_TOPICS.map((t) => ({ url: `${SITE_URL}/paper-search/topics/${t.slug}`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.7 })),
    { url: `${SITE_URL}/certified-pt`, lastModified: now, changeFrequency: "monthly", priority: 0.9 },
    ...CERT_FIELDS.map((f) => ({ url: `${SITE_URL}/certified-pt/${f.slug}`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.7 })),
    { url: `${SITE_URL}/jobs`, lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: `${SITE_URL}/job-hunting`, lastModified: now, changeFrequency: "monthly", priority: 0.9 },
    { url: `${SITE_URL}/hospital-areas`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/kuchikomi`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/kuchikomi/ranking`, lastModified: now, changeFrequency: "daily", priority: 0.7 },
    { url: `${SITE_URL}/facility-areas`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    ...Object.keys(FACILITY_AREA_TYPES).flatMap((t) => [
      { url: `${SITE_URL}/facility-areas/${t}`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.5 },
      ...PREFECTURES.map((p) => ({ url: `${SITE_URL}/facility-areas/${t}/${encodeURIComponent(p)}`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.5 })),
    ]),
    ...PREFECTURES.map((p) => ({ url: `${SITE_URL}/hospital-areas/${encodeURIComponent(p)}`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.6 })),
    { url: `${SITE_URL}/columns/rom-mmt`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_URL}/feedback`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE_URL}/about`, lastModified: now, changeFrequency: "yearly", priority: 0.4 },
    { url: `${SITE_URL}/terms`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE_URL}/privacy`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
  ];

  const columnEntries: MetadataRoute.Sitemap = COLUMNS.map((c) => ({
    url: `${SITE_URL}/columns/${c.slug}`,
    lastModified: new Date(c.updatedAt),
    changeFrequency: "monthly",
    priority: 0.6,
  }));

  const anatomyEntries: MetadataRoute.Sitemap = [
    ...(DISEASES.length ? [{ url: `${SITE_URL}/columns/diseases`, lastModified: new Date(DISEASES.map((d) => d.checkedOn).sort().at(-1)!), changeFrequency: "monthly" as const, priority: 0.6 }] : []),
    ...DISEASES.map((d) => ({ url: `${SITE_URL}/columns/diseases/${d.slug}`, lastModified: new Date(d.checkedOn), changeFrequency: "monthly" as const, priority: 0.6 })),
    ...(TESTS.length ? [{ url: `${SITE_URL}/columns/tests`, lastModified: new Date(TESTS.map((d) => d.checkedOn).sort().at(-1)!), changeFrequency: "monthly" as const, priority: 0.6 }] : []),
    ...(ORGANS.length ? [{ url: `${SITE_URL}/columns/organs`, lastModified: new Date(ORGANS.map((d) => d.checkedOn).sort().at(-1)!), changeFrequency: "monthly" as const, priority: 0.6 }] : []),
    ...ORGANS.map((d) => ({ url: `${SITE_URL}/columns/organs/${d.slug}`, lastModified: new Date(d.checkedOn), changeFrequency: "monthly" as const, priority: 0.6 })),
    ...TESTS.map((d) => ({ url: `${SITE_URL}/columns/tests/${d.slug}`, lastModified: new Date(d.checkedOn), changeFrequency: "monthly" as const, priority: 0.6 })),
    ...MUSCLES.filter((m) => MUSCLE_COLUMNS[m.name]).map((m) => ({ url: `${SITE_URL}/columns/muscles/${encodeURIComponent(m.name)}`, lastModified: new Date("2026-10-20"), changeFrequency: "monthly" as const, priority: 0.5 })),
    ...BONES.filter((b) => BONE_COLUMNS[b.name]).map((b) => ({ url: `${SITE_URL}/columns/bones/${encodeURIComponent(b.name)}`, lastModified: new Date("2026-10-20"), changeFrequency: "monthly" as const, priority: 0.5 })),
  ];

  const { data: pts } = await supabasePublic
    .from("pt_profiles")
    .select("id, updated_at")
    .order("updated_at", { ascending: false })
    .limit(MAX_PROFILES);

  const ptEntries: MetadataRoute.Sitemap = (pts || []).map((pt) => ({
    url: `${SITE_URL}/pts/${pt.id}`,
    lastModified: pt.updated_at ? new Date(pt.updated_at) : now,
    changeFrequency: "weekly",
    priority: 0.6,
  }));

  // 病院ページ（厚労省オープンデータ由来を含む約7,700件）も検索から見つけてもらえるようにする
  // APIの1回あたりの取得上限(1,000件)を超えるため、ページを分けて取得する
  const hospitals: { id: string; created_at: string | null }[] = [];
  for (let from = 0; from < MAX_HOSPITALS; from += 1000) {
    const { data } = await supabasePublic
      .from("hospitals")
      .select("id, created_at")
      // 介護施設などを取り込んで件数が多いため、サイトマップは病院だけ（5万URLの上限と重さを避ける）
      .eq("facility_category", "病院・医療機関")
      .order("created_at", { ascending: false })
      .order("id")
      .range(from, from + 999);
    if (!data || data.length === 0) break;
    hospitals.push(...data);
    if (data.length < 1000) break;
  }

  // 本音のページを本命にした施設は、アプリ側のページを載せない（本音側は kuchikomi/sitemap にある）
  const hospitalEntries: MetadataRoute.Sitemap = hospitals.filter((h) => !PREFER_KUCHIKOMI(h.id)).map((h) => ({
    url: `${SITE_URL}/hospitals/${h.id}`,
    lastModified: h.created_at ? new Date(h.created_at) : now,
    changeFrequency: "monthly",
    priority: 0.5,
  }));

  // 国家試験の過去問（回ごとの一覧と、1問ずつのページ）。実在する問題だけを載せる（欠番・除外の問題は、404になるため）
  const exams = (await getPublicExams()).filter((e) => e.exam_no >= 41);
  const lists = await Promise.all(exams.map((e) => getPublicList(e.exam_no)));
  const kokushiEntries: MetadataRoute.Sitemap = exams.flatMap((e, i) => [
    { url: `${SITE_URL}/kokushi/${e.exam_no}`, lastModified: now, changeFrequency: "yearly" as const, priority: 0.8 },
    ...lists[i]
      .filter((x) => !x.excluded)
      .map((x) => ({
        url: `${SITE_URL}${questionPath(e.exam_no, x.session, x.no)}`,
        lastModified: now,
        changeFrequency: "yearly" as const,
        priority: 0.6,
      })),
  ]);

  // 理学療法士養成校（大学）の、国家試験の合格状況
  const schoolEntries: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/schools`, lastModified: now, changeFrequency: "yearly" as const, priority: 0.8 },
    ...PT_UNIVERSITIES.map((u) => ({
      url: `${SITE_URL}/schools/${encodeURIComponent(u.slug)}`,
      lastModified: now,
      changeFrequency: "yearly" as const,
      priority: 0.7,
    })),
  ];

  // 公開中の求人（運営が承認した組織のものだけが、公開の権限で読める）
  const { data: jobRows } = await supabasePublic.from("job_postings").select("id, updated_at").eq("status", "open").limit(1000);
  const jobEntries: MetadataRoute.Sitemap = (jobRows ?? []).map((j: { id: string; updated_at: string }) => ({
    url: `${SITE_URL}/jobs/${j.id}`,
    lastModified: new Date(j.updated_at),
    changeFrequency: "weekly" as const,
    priority: 0.6,
  }));

  return [...jobEntries, ...staticEntries, ...columnEntries, ...anatomyEntries, ...kokushiEntries, ...schoolEntries, ...ptEntries, ...hospitalEntries];
}
