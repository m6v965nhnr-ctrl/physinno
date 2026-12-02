import type { Metadata } from "next";
import NinteiFrame from "@/components/site/NinteiFrame";
import NinteiMyPage from "@/components/site/NinteiMyPage";

export const metadata: Metadata = {
  title: { absolute: "自分の進捗｜リハ職の資格チェックリスト" },
  alternates: { canonical: "/nintei/mypage" },
  robots: { index: false, follow: true }, // 操作のページ。検索には出さない
};

export default function Page() {
  return (
    <NinteiFrame>
      <NinteiMyPage />
    </NinteiFrame>
  );
}
