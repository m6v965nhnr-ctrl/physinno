import type { Metadata } from "next";
import HospitalDetail from "@/components/hospital/HospitalDetail";

// 画面の本体は、職場口コミサイト（/kuchikomi/[id]）と共有している（components/hospital/HospitalDetail.tsx）
// 画面の本体はブラウザで組み立てるので、サーバーでは、口コミサイトと同じく、月1回だけ作り直す（毎回サーバーで動かさない）
export const revalidate = 2592000;
// 「どのIDがあるか」を返す関数を足さないと、再生成(revalidate)の設定があっても、キャッシュされずに毎回サーバーが組み立てる。空を返せば、最初のアクセスで作って、あとはキャッシュを返す
export function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ id: string }> };

// 検索向けの口コミページ（/kuchikomi/[id]）と、中身が同じ（同じ施設・同じ口コミ）。
// こちらにも検索エンジン向けの作り込み（要約文・構造化データ）がなく重複ページになっていたため、
// 正規URLは /kuchikomi/[id] だとGoogleに伝える（Search Consoleで「クロール済み-インデックス未登録」が多かったため）
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return { alternates: { canonical: `/kuchikomi/${id}` } };
}

export default function HospitalDetailPage() {
  return <HospitalDetail variant="app" />;
}
