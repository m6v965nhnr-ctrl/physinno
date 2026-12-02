import type { Metadata } from "next";
import NinteiFrame from "@/components/site/NinteiFrame";
import SiteRegister from "@/components/site/SiteRegister";

export const metadata: Metadata = {
  title: { absolute: "無料会員登録｜リハ職の資格チェックリスト" },
  alternates: { canonical: "/nintei/register" },
  robots: { index: false, follow: true }, // 操作のページ。検索には出さない
};

export default function Page() {
  return (
    <NinteiFrame>
      <SiteRegister siteKey="nintei" />
    </NinteiFrame>
  );
}
