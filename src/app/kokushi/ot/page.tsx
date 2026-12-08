import GuideIndex, { guideIndexMetadata } from "@/components/kokushi/GuideIndex";

export const metadata = guideIndexMetadata("ot");
export default function Page() {
  return <GuideIndex prof="ot" />;
}
