import type { Metadata } from "next";
import PaperSiteFrame from "@/components/paper-search/PaperSiteFrame";
import SiteLogin from "@/components/site/SiteLogin";

export const metadata: Metadata = {
  title: { absolute: "ログイン｜リハ職の論文検索" },
  alternates: { canonical: "/paper-search/login" },
  robots: { index: false, follow: true }, // 操作のページ。検索には出さない
};

export default function Page() {
  return (
    <PaperSiteFrame>
      <SiteLogin siteKey="paper" />
    </PaperSiteFrame>
  );
}
