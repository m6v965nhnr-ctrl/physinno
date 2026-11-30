import type { Metadata } from "next";
import KuchikomiFrame from "@/components/kuchikomi/KuchikomiFrame";
import SiteLogin from "@/components/site/SiteLogin";

export const metadata: Metadata = {
  title: { absolute: "ログイン｜リハ職の本音" },
  alternates: { canonical: "/kuchikomi/login" },
  robots: { index: false, follow: true }, // 操作のページ。検索には出さない
};

export default function Page() {
  return (
    <KuchikomiFrame>
      <SiteLogin siteKey="kuchikomi" />
    </KuchikomiFrame>
  );
}
