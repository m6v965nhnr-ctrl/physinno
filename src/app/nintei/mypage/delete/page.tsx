import type { Metadata } from "next";
import NinteiFrame from "@/components/site/NinteiFrame";
import DeleteAccountForm from "@/components/DeleteAccountForm";

export const metadata: Metadata = {
  title: { absolute: "退会｜リハ職の資格チェックリスト" },
  alternates: { canonical: "/nintei/mypage/delete" },
  robots: { index: false, follow: true }, // 操作のページ。検索には出さない
};

export default function Page() {
  return (
    <NinteiFrame>
      <DeleteAccountForm site="nintei" />
    </NinteiFrame>
  );
}
