"use client";

import { useIsHidden } from "@/lib/hidden";
import type { ReportTargetType } from "@/lib/reports";

// 「表示しない」にした投稿は出さない。余分な要素は足さない（一覧の並びや余白が変わらないように）
export default function Hideable({ type, id, children }: { type: ReportTargetType; id: string; children: React.ReactNode }) {
  return useIsHidden(type, id) ? null : <>{children}</>;
}
