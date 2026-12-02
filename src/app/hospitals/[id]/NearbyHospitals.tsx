import Link from "next/link";
import { supabasePublic } from "@/lib/supabasePublic";

// 同じ市区町村の、ほかの病院へのリンク。ページを1つ見た人が、続けて地域の病院を見られるようにする（検索エンジンにも、つながりが伝わる）
export default async function NearbyHospitals({ id, prefecture, city }: { id: string; prefecture: string | null; city: string | null }) {
  if (!prefecture || !city) return null;
  const { data } = await supabasePublic.from("hospitals").select("id, name").eq("prefecture", prefecture).eq("city", city).neq("id", id).order("id").limit(8);
  const items = (data ?? []) as { id: string; name: string }[];
  if (items.length === 0) return null;
  return (
    <nav aria-label="同じ地域の病院" className="mx-auto max-w-2xl px-6 pb-10">
      <h2 className="text-sm font-bold text-gray-900">
        {prefecture}
        {city}の、ほかの病院・施設
      </h2>
      <ul className="mt-3 flex flex-wrap gap-2">
        {items.map((h) => (
          <li key={h.id}>
            <Link href={`/hospitals/${h.id}`} className="block rounded-full border border-gray-300 bg-white px-3 py-1.5 text-xs text-gray-800 hover:border-gray-500">
              {h.name}
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs">
        <Link href={`/hospital-areas/${encodeURIComponent(prefecture)}`} className="text-blue-600 underline">
          {prefecture}の病院一覧を見る →
        </Link>
      </p>
    </nav>
  );
}
