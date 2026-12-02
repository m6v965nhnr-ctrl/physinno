import Link from "next/link";
import PaperSiteFrame from "@/components/paper-search/PaperSiteFrame";
import SiteHeaderActions from "@/components/site/SiteHeaderActions";
import SiteMenu from "@/components/site/SiteMenu";
import { KUCHIKOMI_SITE } from "@/lib/kuchikomi";
import { getReviewTotals } from "@/lib/server/kuchikomiTotals";

// 職場口コミサイトの共通の枠（ヘッダー・フッター）。Re:lightの画面へは移らず、このサイトの中で完結させる
// ヘッダーには、現在の口コミの件数を常に出す（1件以上あるとき。数字はDBの実数）
export default async function KuchikomiFrame({ children }: { children: React.ReactNode }) {
  const { reviews } = await getReviewTotals().catch(() => ({ reviews: 0 }));
  const badge =
    reviews > 0 ? (
      <Link href="/kuchikomi#reviewed" className="ml-1 inline-flex items-center whitespace-nowrap rounded-full bg-relight-gradient px-1.5 py-0.5 text-[10px] font-bold text-gray-900 sm:text-[11px]" aria-label={`現在の口コミは${reviews}件`}>
        <span className="hidden sm:inline">口コミ</span>{reviews}件
      </Link>
    ) : null;
  return <PaperSiteFrame site={{ ...KUCHIKOMI_SITE, actions: <SiteHeaderActions siteKey="kuchikomi" />, menu: <SiteMenu siteKey="kuchikomi" />, badge }}>{children}</PaperSiteFrame>;
}
