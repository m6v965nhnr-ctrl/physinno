import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { supabasePublic } from "@/lib/supabasePublic";
import { facilityGroup } from "@/lib/reviewItems";
import KuchikomiFrame from "@/components/kuchikomi/KuchikomiFrame";
import ReviewForm from "@/components/kuchikomi/ReviewForm";

type Props = { params: Promise<{ id: string }> };

export const metadata: Metadata = {
  title: { absolute: "口コミを投稿する｜リハ職の本音" },
  robots: { index: false, follow: false }, // 操作のページ。検索には出さない
};

export default async function KuchikomiWriteHospitalPage({ params }: Props) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { data } = await supabasePublic.from("hospitals").select("id, name, facility_category, facility_type").eq("id", id).maybeSingle();
  if (!data) notFound();
  return (
    <KuchikomiFrame>
      <div className="mx-auto max-w-2xl px-5 py-8">
        <ReviewForm hospitalId={data.id as string} hospitalName={data.name as string} group={facilityGroup(data.facility_category as string | null, data.facility_type as string | null)} />
      </div>
    </KuchikomiFrame>
  );
}
