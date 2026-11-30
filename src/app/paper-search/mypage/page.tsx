import type { Metadata } from "next";
import PaperSiteFrame from "@/components/paper-search/PaperSiteFrame";
import PaperMyPage from "@/components/site/PaperMyPage";

export const metadata: Metadata = {
  title: { absolute: "マイページ｜リハ職の論文検索" },
  alternates: { canonical: "/paper-search/mypage" },
  robots: { index: false, follow: true }, // 操作のページ。検索には出さない
};

export default function Page() {
  return (
    <PaperSiteFrame>
      <PaperMyPage />
    </PaperSiteFrame>
  );
}
