import type { Metadata } from "next";
import KuchikomiFrame from "@/components/kuchikomi/KuchikomiFrame";
import RankingBoard from "@/components/kuchikomi/RankingBoard";

const TITLE = "項目ごとのランキング｜リハ職の本音（PT・OT・STの職場口コミ）";
const DESCRIPTION = "理学療法士・作業療法士・言語聴覚士の口コミから、教育体制・残業の少なさ・人に紹介できるなど、項目ごとに上位の職場を表示します。職種や施設の種類でも絞れます。";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/kuchikomi/ranking" },
  openGraph: { title: TITLE, description: DESCRIPTION, url: "/kuchikomi/ranking", type: "website", siteName: "リハ職の本音", locale: "ja_JP" },
};

export default function KuchikomiRankingPage() {
  return (
    <KuchikomiFrame>
      <div className="mx-auto max-w-2xl px-5 py-6">
        <h1 className="text-2xl font-black text-gray-900">項目ごとのランキング</h1>
        <p className="mt-2 text-sm leading-6 text-gray-700">口コミの点数の平均が高い順に、上位10施設まで表示します。気になる項目を選んでください。</p>
        <RankingBoard />
      </div>
    </KuchikomiFrame>
  );
}
