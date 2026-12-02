import { unstable_cache } from "next/cache";
import { listReviewedHospitals } from "@/lib/kuchikomi";

// 口コミの現在の件数（すべてDBの実数）。どのページも毎回DBを読まないよう、1時間ずつ使い回す
// shortcut: 施設ごとの一覧(最大1,000施設)から数える。施設が1,000を超えたら、件数だけを返すRPCを足す
export const getReviewTotals = unstable_cache(
  async () => {
    const list = await listReviewedHospitals(1000);
    const reviews = list.reduce((n, h) => n + h.review_count, 0);
    // 直近7日に、新しい口コミが付いた施設の数
    const recentFacilities = list.filter((h) => h.last_at && Date.now() - new Date(h.last_at).getTime() <= 7 * 86400000).length;
    return { reviews, facilities: list.length, recentFacilities };
  },
  ["kuchikomi-review-totals"],
  { revalidate: 3600 }
);
