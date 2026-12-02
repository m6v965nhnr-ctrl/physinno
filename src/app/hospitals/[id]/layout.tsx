import { cache } from "react";
import type { Metadata } from "next";
import { supabasePublic } from "@/lib/supabasePublic";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import type { Hospital } from "@/lib/hospitals";
import { HOSPITAL_COLUMNS } from "@/lib/hospitalColumns";
import { getReviewStats as getReviewStatsRpc } from "@/lib/kuchikomi";
import { PREFER_KUCHIKOMI } from "@/lib/canonicalPilot";
import { HospitalInitialProvider } from "./HospitalInitial";
import NearbyHospitals from "./NearbyHospitals";

type Props = { params: Promise<{ id: string }>; children: React.ReactNode };

// メタ情報と構造化データで同じ病院を使うので、1回のリクエストの中では、1度だけ取得する
const getHospital = cache(async (id: string) => {
  const { data } = await supabasePublic.from("hospitals").select(HOSPITAL_COLUMNS).eq("id", id).maybeSingle();
  return (data as Hospital | null) ?? null;
});

// 口コミの平均・件数を、検索結果のスニペット（概要文・星評価の構造化データ）に使う。
// 口コミ一覧は、ログインなしだと3件までしか返らないので、件数・平均は集計用のRPCから取る
const getReviewStats = cache(async (id: string) => {
  const stats = await getReviewStatsRpc(id);
  if (!stats || stats.review_count === 0 || stats.avg_overall == null) return null;
  return { average: stats.avg_overall, count: stats.review_count };
});

export async function generateMetadata({ params }: Pick<Props, "params">): Promise<Metadata> {
  const { id } = await params;

  const hospital = await getHospital(id);

  if (!hospital) {
    return { title: "病院ページ", robots: { index: false, follow: true } };
  }

  const stats = await getReviewStats(id);

  const place = [hospital.prefecture, hospital.city].filter(Boolean).join("");
  const title = stats ? `${hospital.name}の口コミ（${stats.count}件）と職場環境` : `${hospital.name}の基本情報と職場環境の口コミ`;
  const description = stats
    ? `${place ? `${place}の` : ""}${hospital.name}で働く理学療法士による、実際の職場環境のリアルな口コミ${stats.count}件（6項目の評価、平均${stats.average.toFixed(1)}/10）。基本情報・疾患比率・採用情報も確認できます。`
    : `${place ? `${place}の` : ""}${hospital.name}の基本情報、疾患比率、採用情報、理学療法士による実際の職場環境のリアルな口コミ（6項目の評価）を確認できます。`;

  // 試験中: 一部の施設は、検索エンジンに、本音のページ（/kuchikomi/[id]）を本命として伝える（lib/canonicalPilot.ts）
  const main = PREFER_KUCHIKOMI(id) ? `/kuchikomi/${id}` : `/hospitals/${id}`;
  return {
    title,
    description,
    alternates: { canonical: main },
    openGraph: {
      title: `${title}｜${SITE_NAME}`,
      description,
      url: main,
    },
    twitter: {
      card: "summary_large_image",
      title: `${title}｜${SITE_NAME}`,
      description,
    },
  };
}

// 検索エンジンに、病院の基本情報（公開されている施設情報）を、構造化データとして伝える
export default async function HospitalLayout({ params, children }: Props) {
  const { id } = await params;
  const hospital = await getHospital(id);

  if (!hospital) return <HospitalInitialProvider hospital={null}>{children}</HospitalInitialProvider>;

  const stats = await getReviewStats(id);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Hospital",
        name: hospital.name,
        url: `${SITE_URL}/hospitals/${id}`,
        ...(hospital.website ? { sameAs: [hospital.website] } : {}),
        ...(hospital.phone ? { telephone: hospital.phone } : {}),
        address: {
          "@type": "PostalAddress",
          addressCountry: "JP",
          ...(hospital.prefecture ? { addressRegion: hospital.prefecture } : {}),
          ...(hospital.city ? { addressLocality: hospital.city } : {}),
          ...(hospital.address ? { streetAddress: hospital.address } : {}),
        },
        // 理学療法士による職場環境の口コミ（1〜10点）。検索結果の星評価に使われることがある
        ...(stats
          ? {
              aggregateRating: {
                "@type": "AggregateRating",
                ratingValue: stats.average.toFixed(1),
                reviewCount: stats.count,
                bestRating: "10",
                worstRating: "1",
              },
            }
          : {}),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "ホーム", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "病院を都道府県から探す", item: `${SITE_URL}/hospital-areas` },
          ...(hospital.prefecture
            ? [{ "@type": "ListItem", position: 3, name: `${hospital.prefecture}の病院一覧`, item: `${SITE_URL}/hospital-areas/${encodeURIComponent(hospital.prefecture)}` }]
            : []),
          { "@type": "ListItem", position: hospital.prefecture ? 4 : 3, name: hospital.name, item: `${SITE_URL}/hospitals/${id}` },
        ],
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        // "<" をエスケープして、文字列から <script> を抜け出せないようにする
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <HospitalInitialProvider hospital={hospital}>{children}</HospitalInitialProvider>
      <NearbyHospitals id={hospital.id} prefecture={hospital.prefecture} city={hospital.city} category={hospital.facility_category} type={hospital.facility_type} />
    </>
  );
}
