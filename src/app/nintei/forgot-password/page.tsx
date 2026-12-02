import type { Metadata } from "next";
import NinteiFrame from "@/components/site/NinteiFrame";
import ForgotPasswordForm from "@/components/ForgotPasswordForm";

export const metadata: Metadata = {
  title: { absolute: "パスワードの再設定｜リハ職の資格チェックリスト" },
  alternates: { canonical: "/nintei/forgot-password" },
  robots: { index: false, follow: true }, // 操作のページ。検索には出さない
};

export default function Page() {
  return (
    <NinteiFrame>
      <ForgotPasswordForm loginHref="/nintei/login" />
    </NinteiFrame>
  );
}
