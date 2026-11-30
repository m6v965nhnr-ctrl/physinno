import type { Metadata } from "next";
import PaperSiteFrame from "@/components/paper-search/PaperSiteFrame";
import ForgotPasswordForm from "@/components/ForgotPasswordForm";

export const metadata: Metadata = {
  title: { absolute: "パスワードの再設定｜リハ職の論文検索" },
  alternates: { canonical: "/paper-search/forgot-password" },
  robots: { index: false, follow: true }, // 操作のページ。検索には出さない
};

export default function Page() {
  return (
    <PaperSiteFrame>
      <ForgotPasswordForm loginHref="/paper-search/login" />
    </PaperSiteFrame>
  );
}
