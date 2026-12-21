import GuideIndex, { guideIndexMetadata } from "@/components/kokushi/GuideIndex";

export const metadata = guideIndexMetadata("anma");
export default function Page() {
  return <GuideIndex prof="anma" />;
}
