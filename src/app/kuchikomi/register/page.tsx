import type { Metadata } from "next";
import KuchikomiFrame from "@/components/kuchikomi/KuchikomiFrame";
import SiteRegister from "@/components/site/SiteRegister";

export const metadata: Metadata = {
  title: { absolute: "無料会員登録｜リハ職の本音" },
  alternates: { canonical: "/kuchikomi/register" },
  robots: { index: false, follow: true }, // 操作のページ。検索には出さない
};

export default function Page() {
  return (
    <KuchikomiFrame>
      <SiteRegister siteKey="kuchikomi" />
    </KuchikomiFrame>
  );
}
