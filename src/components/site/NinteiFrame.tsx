import PaperSiteFrame from "@/components/paper-search/PaperSiteFrame";
import SiteHeaderActions from "@/components/site/SiteHeaderActions";
import SiteMenu from "@/components/site/SiteMenu";
import { NINTEI_SITE } from "@/lib/nintei";

// 「リハ職の資格チェックリスト」の共通の枠
export default function NinteiFrame({ children }: { children: React.ReactNode }) {
  return <PaperSiteFrame site={{ ...NINTEI_SITE, actions: <SiteHeaderActions siteKey="nintei" />, menu: <SiteMenu siteKey="nintei" /> }}>{children}</PaperSiteFrame>;
}
