import Link from "next/link";
import { findOrgans } from "@/lib/organMatch";
import { findTests } from "@/lib/testMatch";
import { findDiseases } from "@/lib/diseaseMatch";
import { findAnatomy } from "@/lib/muscleMatch";
import { MUSCLE_COLUMNS } from "@/content/muscles/columnsMuscles";
import { BONE_COLUMNS } from "@/content/muscles/columnsBones";

const short = (n: string) => n.replace(/\(.*?\)|（.*?）/g, "");

// 問題文・選択肢に出てくる用語の、くわしい解説ページ（臓器・疾患・検査・筋・骨）へのリンク。調べものが続くので、見るページが増え、検索エンジンにもつながりが伝わる
export default function RelatedCards({ text }: { text: string }) {
  const { muscles, bones } = findAnatomy(text);
  const links = [
    ...findOrgans(text).map((x) => ({ href: `/columns/organs/${x.slug}`, label: short(x.name), kind: "臓器・仕組み" })),
    ...findDiseases(text).map((x) => ({ href: `/columns/diseases/${x.slug}`, label: short(x.name), kind: "疾患" })),
    ...findTests(text).map((x) => ({ href: `/columns/tests/${x.slug}`, label: short(x.name), kind: "検査・基準値" })),
    ...muscles.filter((m) => MUSCLE_COLUMNS[m.name]).map((m) => ({ href: `/columns/muscles/${encodeURIComponent(m.name)}`, label: m.name, kind: "筋" })),
    ...bones.filter((b) => BONE_COLUMNS[b.name]).map((b) => ({ href: `/columns/bones/${encodeURIComponent(b.name)}`, label: b.name, kind: "骨" })),
  ].slice(0, 10);
  if (links.length === 0) return null;
  return (
    <section className="mt-4 rounded-2xl border border-gray-100 bg-white p-5" aria-labelledby="related-cards">
      <h2 id="related-cards" className="text-sm font-bold text-gray-900">この問題に出てくる用語を、くわしく調べる</h2>
      <ul className="mt-3 flex flex-wrap gap-2">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="block rounded-full border border-gray-300 bg-white px-3 py-1.5 text-xs text-gray-800 hover:border-gray-500">
              {l.label}
              <span className="ml-1 text-[10px] text-gray-400">{l.kind}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
