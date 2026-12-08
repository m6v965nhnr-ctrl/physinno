// 認定の解説ページ（検索から来る人向け）。条件は、進捗のチェックリストと同じデータ（lib/qualificationCatalog）から作るので、
// ここに数字を書き足さない。制度が変わったら、データのほうを直す
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import NinteiFrame from "@/components/site/NinteiFrame";
import AdUnit from "@/components/AdUnit";
import { ldJson } from "@/lib/jsonLd";
import { GUIDE_DEFAULT, NINTEI_GUIDES, ninteiGuide } from "@/lib/ninteiGuides";
import { fieldsFor, requirementsFor, type QualificationKind, type RequirementSet, POINT_GUIDE } from "@/lib/qualificationCatalog";
import { SITES, siteRegisterHref } from "@/lib/standaloneSites";
import { SITE_NAME, SITE_URL } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export function generateStaticParams() {
  return NINTEI_GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const g = ninteiGuide((await params).slug);
  if (!g) return {};
  const url = `/nintei/guide/${g.slug}`;
  return {
    title: { absolute: g.title },
    description: g.description,
    alternates: { canonical: url },
    openGraph: { title: g.title, description: g.description, url, type: "article", siteName: SITES.nintei.brand, locale: "ja_JP", images: ["/nintei/opengraph-image"] },
    twitter: { card: "summary_large_image", title: g.title, description: g.description, images: ["/nintei/opengraph-image"] },
  };
}

function Requirements({ set }: { set: RequirementSet }) {
  return (
    <>
      <ol className="mt-3 space-y-2">
        {set.items.map((item, i) => (
          <li key={item.key} className="flex gap-3 rounded-2xl border border-gray-200 bg-white p-4">
            <span aria-hidden="true" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-relight-gradient text-xs font-bold">{i + 1}</span>
            <span className="min-w-0">
              <span className="block text-sm font-bold leading-6 text-gray-900">
                {item.label}
                {item.count && <span className="ml-1 whitespace-nowrap font-semibold text-gray-600">（{item.count.total}{item.count.unit}）</span>}
              </span>
              {item.detail && <span className="mt-0.5 block text-xs leading-5 text-gray-700">{item.detail}</span>}
              {item.url && (
                <a href={item.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-8 items-center text-xs text-gray-600 underline">根拠（協会のページ） ↗</a>
              )}
            </span>
          </li>
        ))}
      </ol>
      {set.notes.length > 0 && (
        <ul className="mt-3 space-y-1 text-xs leading-5 text-gray-700">
          {set.notes.map((n) => (
            <li key={n} className="break-words">※ {n}</li>
          ))}
        </ul>
      )}
    </>
  );
}

// 認定・専門理学療法士の更新の、点数の目安（協会「更新に関わる点数基準」2026年4月更新）。条件の一覧のあとに出す
function PointGuide() {
  return (
    <div className="mt-4 rounded-2xl border border-gray-200 bg-white p-4">
      <h3 className="text-sm font-bold text-gray-900">点数の目安（何をすると、何点？）</h3>
      <ul className="mt-2 divide-y divide-gray-100 text-xs leading-5 text-gray-700">
        {POINT_GUIDE.map((g) => (
          <li key={g.label} className="flex justify-between gap-3 py-1.5">
            <span className="break-words">{g.label}</span>
            <span className="shrink-0 font-bold text-gray-900">{g.points}</span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-[11px] leading-5 text-gray-500">協会「認定・専門理学療法士 更新に関わる点数基準」（2026年4月更新）をもとにした目安です。細かい決まり（対象の学会・雑誌など）は、協会の資料で確認してください。登録理学療法士の更新ポイントは、別の数え方です。</p>
    </div>
  );
}

// 専門作業療法士の、分野で変わる部分（事例の数・事例報告の数）を1つの表にする
function FieldTable() {
  const kind: QualificationKind = "ot_specialist";
  const rows = fieldsFor(kind, "acquire").map((field) => {
    const items = requirementsFor(kind, "acquire", field).items;
    const find = (key: string) => items.find((i) => i.key === key);
    const cases = find("cases")?.count;
    const report = find("case-report");
    return {
      field,
      cases: cases ? `${cases.total}${cases.unit}以上` : "手引きで確認",
      report: report?.count ? `${report.count.total}${report.count.unit}` : "手引きで確認",
      url: find("basic")?.url ?? "",
    };
  });
  return (
    <div className="mt-3 overflow-x-auto rounded-2xl border border-gray-200 bg-white">
      <table className="w-full text-left text-xs">
        <thead>
          <tr className="border-b border-gray-200 text-gray-600">
            <th scope="col" className="px-3 py-2">分野</th>
            <th scope="col" className="px-2 py-2">事例の経験</th>
            <th scope="col" className="px-2 py-2">事例報告</th>
            <th scope="col" className="whitespace-nowrap px-3 py-2">手引き</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.field} className="border-b border-gray-100 last:border-b-0">
              <th scope="row" className="px-3 py-2 font-semibold text-gray-900">{r.field}</th>
              <td className="px-2 py-2 text-gray-700">{r.cases}</td>
              <td className="px-2 py-2 text-gray-700">{r.report}</td>
              <td className="px-3 py-1"><a href={r.url} target="_blank" rel="noopener noreferrer" aria-label={`${r.field}の手引き`} className="inline-flex min-h-8 items-center whitespace-nowrap underline">開く ↗</a></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default async function NinteiGuidePage({ params }: Props) {
  const g = ninteiGuide((await params).slug);
  if (!g) notFound();
  const url = `${SITE_URL}/nintei/guide/${g.slug}`;
  const register = `${siteRegisterHref(SITES.nintei)}&next=%2Fnintei%2Fmypage`;
  const jsonLd = [
    { "@context": "https://schema.org", "@type": "Article", headline: g.h1, description: g.description, inLanguage: "ja", mainEntityOfPage: url, datePublished: g.published ?? GUIDE_DEFAULT.date, dateModified: g.modified ?? GUIDE_DEFAULT.date, author: { "@type": "Organization", name: SITE_NAME }, publisher: { "@type": "Organization", name: SITE_NAME } },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: SITES.nintei.brand, item: `${SITE_URL}/nintei` },
        { "@type": "ListItem", position: 2, name: g.h1, item: url },
      ],
    },
  ];

  return (
    <NinteiFrame>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(jsonLd) }} />
      <article className="mx-auto max-w-3xl px-5 py-6">
        <nav className="text-xs text-gray-500" aria-label="パンくず">
          <Link href="/nintei" className="underline">{SITES.nintei.brand}</Link> › {g.name}
        </nav>
        <h1 className="mt-3 text-2xl font-black leading-snug text-gray-900 sm:text-3xl">{g.h1}</h1>
        <p className="mt-2 text-sm leading-7 text-gray-700">{g.lead}</p>
        <p className="mt-2 rounded-2xl bg-gray-100 px-4 py-2.5 text-xs leading-5 text-gray-700">
          確認日: {g.checked ?? GUIDE_DEFAULT.checked}（協会の公開資料）。このサイトは協会の公式サービスではありません。申請の前に、必ず協会の最新の案内を確認してください。
        </p>
        <ul className="mt-3 flex flex-wrap gap-2 text-xs font-bold">
          {g.sections.map((s) => (
            <li key={s.id}><a href={`#${s.id}`} className="inline-flex min-h-9 items-center rounded-full border border-gray-300 bg-white px-3 text-gray-900">{s.title}</a></li>
          ))}
        </ul>

        {g.sections.map((s) => (
          <section key={s.id} id={s.id} className="mt-8 scroll-mt-16">
            <h2 className="text-lg font-bold leading-snug text-gray-900">{s.title}</h2>
            {s.intro && <p className="mt-1 text-sm leading-7 text-gray-700">{s.intro}</p>}
            {s.table && <FieldTable />}
            {s.fields && (
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {fieldsFor(s.kind, s.mode).map((f) => (
                  <li key={f} className="rounded-full bg-gray-100 px-3 py-1.5 text-xs font-semibold text-gray-800">{f}</li>
                ))}
              </ul>
            )}
            {!s.noItems && <Requirements set={sectionSet(s)} />}
            {s.points && <PointGuide />}
          </section>
        ))}

        <section className="mt-10 rounded-3xl bg-relight-gradient p-5 text-center">
          <h2 className="text-base font-black text-gray-900">この条件を、チェックリストで管理する</h2>
          <p className="mt-1 text-sm leading-6 text-gray-900">済んだものにチェックすると、次にやることが分かります。無料・約1分で登録できます。</p>
          <Link href={register} className="mt-3 inline-block rounded-full bg-white px-6 py-3 text-sm font-bold text-gray-900 shadow-md">無料で登録して管理する</Link>
        </section>

        <AdUnit extra className="mt-8" />

        <section className="mt-8">
          <h2 className="text-base font-bold text-gray-900">ほかの認定の解説</h2>
          <ul className="mt-2 space-y-1">
            {[...NINTEI_GUIDES.filter((x) => x.slug !== g.slug).map((x) => ({ href: `/nintei/guide/${x.slug}`, label: x.h1 })), { href: "/certified-pt", label: "認定理学療法士の取り方" }].map((l) => (
              <li key={l.href}><Link href={l.href} className="inline-flex min-h-9 items-center text-sm font-semibold text-gray-900 underline">{l.label} →</Link></li>
            ))}
          </ul>
        </section>
      </article>
    </NinteiFrame>
  );
}

function sectionSet(s: { kind: QualificationKind; mode: "acquire" | "renew"; field?: string; hide?: string[] }): RequirementSet {
  const set = requirementsFor(s.kind, s.mode, s.field ?? null);
  return s.hide ? { ...set, items: set.items.filter((i) => !s.hide!.includes(i.key)) } : set;
}
