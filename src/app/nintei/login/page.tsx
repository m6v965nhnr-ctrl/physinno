import type { Metadata } from "next";
import NinteiFrame from "@/components/site/NinteiFrame";
import SiteLogin from "@/components/site/SiteLogin";

export const metadata: Metadata = {
  title: { absolute: "ログイン｜リハ職の資格チェックリスト" },
  alternates: { canonical: "/nintei/login" },
  robots: { index: false, follow: true }, // 操作のページ。検索には出さない
};

export default function Page() {
  return (
    <NinteiFrame>
      <SiteLogin siteKey="nintei" />
    </NinteiFrame>
  );
}
