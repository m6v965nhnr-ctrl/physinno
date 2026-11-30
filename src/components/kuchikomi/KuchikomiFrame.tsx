import PaperSiteFrame from "@/components/paper-search/PaperSiteFrame";
import SiteHeaderActions from "@/components/site/SiteHeaderActions";
import SiteMenu from "@/components/site/SiteMenu";
import { KUCHIKOMI_SITE } from "@/lib/kuchikomi";

// 職場口コミサイトの共通の枠（ヘッダー・フッター）。Re:lightの画面へは移らず、このサイトの中で完結させる
export default function KuchikomiFrame({ children }: { children: React.ReactNode }) {
  return <PaperSiteFrame site={{ ...KUCHIKOMI_SITE, actions: <SiteHeaderActions siteKey="kuchikomi" />, menu: <SiteMenu siteKey="kuchikomi" /> }}>{children}</PaperSiteFrame>;
}
