import { ogCard, OG_SIZE } from "@/lib/server/ogCard";

export const alt = "リハ職の認定ナビ｜PT・OT・STの認定の進み具合を管理";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return ogCard({ badge: "PT・OT・STの認定", title: "リハ職の認定ナビ", sub: "認定まで、あと何をすればいい？" });
}
