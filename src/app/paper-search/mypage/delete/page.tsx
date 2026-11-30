import type { Metadata } from "next";
import PaperSiteFrame from "@/components/paper-search/PaperSiteFrame";
import DeleteAccountForm from "@/components/DeleteAccountForm";

export const metadata: Metadata = {
  title: { absolute: "退会｜リハ職の論文検索" },
  alternates: { canonical: "/paper-search/mypage/delete" },
  robots: { index: false, follow: true }, // 操作のページ。検索には出さない
};

export default function Page() {
  return (
    <PaperSiteFrame>
      <DeleteAccountForm site="paper" />
    </PaperSiteFrame>
  );
}
