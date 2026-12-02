import Link from "next/link";
import { supabasePublic } from "@/lib/supabasePublic";

type Props = { id: string; prefecture: string | null; city: string | null; category?: string | null; type?: string | null };

// 同じ市区町村の、ほかの病院へのリンク。ページを1つ見た人が、続けて地域の病院を見られるようにする（検索エンジンにも、つながりが伝わる）
// あわせて、その地域の中で、この施設の種類がどれくらいあるかを、収録している件数から書く（出典の表記は、ページ上部にある）
export default async function NearbyHospitals({ id, prefecture, city, category, type }: Props) {
  if (!prefecture || !city) return null;
  const kind = type ?? category ?? null;
  const sameKind = (q: ReturnType<typeof base>) => (type ? q.eq("facility_type", type) : category ? q.eq("facility_category", category) : null);
  const base = () => supabasePublic.from("hospitals").select("id", { count: "exact", head: true }).eq("prefecture", prefecture);

  const [near, cityAll, cityKind, prefKind] = await Promise.all([
    supabasePublic.from("hospitals").select("id, name").eq("prefecture", prefecture).eq("city", city).neq("id", id).order("id").limit(8),
    base().eq("city", city),
    kind ? sameKind(base().eq("city", city)) : null,
    kind ? sameKind(base()) : null,
  ]);
  const items = (near.data ?? []) as { id: string; name: string }[];
  const nCity = cityAll.count ?? 0;
  const nCityKind = cityKind?.count ?? 0;
  const nPrefKind = prefKind?.count ?? 0;
  if (items.length === 0 && nCity === 0) return null;
  const pct = nPrefKind > 0 ? Math.round((nCityKind / nPrefKind) * 100) : 0;

  return (
    <nav aria-label="同じ地域の病院" className="mx-auto max-w-2xl px-6 pb-10">
      {nCity > 0 && (
        <section className="mb-6">
          <h2 className="text-sm font-bold text-gray-900">
            {prefecture}
            {city}の中での位置づけ
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-gray-700">
            Re:lightが収録している公的データの上で、{prefecture}
            {city}には、病院・施設が{nCity.toLocaleString()}件あります。
            {kind && nCityKind > 0 && (
              <>
                そのうち、この施設と同じ「{kind}」は{nCityKind.toLocaleString()}件で、{prefecture}全体の{nPrefKind.toLocaleString()}件のうち、約{pct}%がこの市区町村にあります。
              </>
            )}
            件数は、国や自治体が公表しているデータを取り込んだ時点のもので、実際の数と違うことがあります。職場を選ぶときは、同じ種類の施設を比べて、口コミや求人もあわせて確かめてください。
          </p>
        </section>
      )}
      {items.length > 0 && (
        <>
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
        </>
      )}
      <p className="mt-3 text-xs">
        <Link href={`/hospital-areas/${encodeURIComponent(prefecture)}`} className="text-blue-600 underline">
          {prefecture}の病院一覧を見る →
        </Link>
      </p>
    </nav>
  );
}
