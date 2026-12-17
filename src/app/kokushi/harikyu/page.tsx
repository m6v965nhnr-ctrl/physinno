import GuideIndex, { guideIndexMetadata } from "@/components/kokushi/GuideIndex";

export const metadata = guideIndexMetadata("harikyu");
export default function Page() {
  return <GuideIndex prof="harikyu" />;
}
