import GuidePage, { guideMetadata, guideParams } from "@/components/kokushi/GuidePage";

// 国試解説ページ（1ページ5問）。内容は src/content/kokushi-guide/ot/ のJSON。一致しない問題のあるページは、一覧に出ず、公開されない
export const dynamicParams = false;
export const generateStaticParams = () => guideParams("ot");
export const generateMetadata = ({ params }: { params: Promise<{ slug: string }> }) => guideMetadata("ot", params);
export default function Page({ params }: { params: Promise<{ slug: string }> }) {
  return <GuidePage prof="ot" params={params} />;
}
