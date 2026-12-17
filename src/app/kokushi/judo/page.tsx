import GuideIndex, { guideIndexMetadata } from "@/components/kokushi/GuideIndex";

export const metadata = guideIndexMetadata("judo");
export default function Page() {
  return <GuideIndex prof="judo" />;
}
