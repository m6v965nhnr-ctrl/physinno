import { ogCard, OG_SIZE } from "@/lib/server/ogCard";

export const alt = "でぐちのOT相談室｜作業療法士のための個別相談（LINE・無料モニター）";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return ogCard({ badge: "作業療法士・OT学生のための個別相談", title: "でぐちのOT相談室", sub: "「これで合ってる？」を、一人で抱えなくていい場所。" });
}
