import type { Metadata } from "next";
import PaperSiteFrame from "@/components/paper-search/PaperSiteFrame";
import SiteRegister from "@/components/site/SiteRegister";

export const metadata: Metadata = {
  title: { absolute: "無料会員登録｜リハ職の論文検索" },
  alternates: { canonical: "/paper-search/register" },
  robots: { index: false, follow: true }, // 操作のページ。検索には出さない
};

export default function Page() {
  return (
    <PaperSiteFrame>
      <SiteRegister siteKey="paper" />
    </PaperSiteFrame>
  );
}
