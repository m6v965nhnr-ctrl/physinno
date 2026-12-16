import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ldJson } from "@/lib/jsonLd";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { PROF_BODY, PROF_LABEL, SESSION_LABEL, getGuidePage, guideSlug, listGuidePages, reiwa, examYear, type GuidePageData, type Prof } from "@/lib/kokushiGuide";
import GuideQuestions from "@/components/kokushi/GuideQuestions";

const titleOf = (p: GuidePageData) => {
  const round = PROF_BODY[p.prof] ? `第${p.exam}回` : `第${p.exam}回（令和${reiwa(p.exam)}年）`;
  return `${round}${PROF_LABEL[p.prof]}国家試験 解説【${SESSION_LABEL[p.session]}問題${p.from}〜${p.to}】`;
};
const pathOf = (p: Pick<GuidePageData, "prof" | "exam" | "session" | "from" | "to">) => `/kokushi/${p.prof}/${guideSlug(p)}`;

export function guideParams(prof: Prof) {
  return listGuidePages(prof).map((p) => ({ slug: guideSlug(p) }));
}

export async function guideMetadata(prof: Prof, params: Promise<{ slug: string }>): Promise<Metadata> {
  const p = getGuidePage(prof, (await params).slug);
  if (!p) return {};
  const title = `${titleOf(p)}｜出典を突き合わせて確認`;
  const alt = PROF_BODY[prof];
  const round = alt ? `第${p.exam}回` : `${examYear(p.exam)}年実施の第${p.exam}回`;
  const checkedAgainst = alt ? "法令・学会ガイドライン・教科書・公的統計など一次資料" : "解説サイト・公的資料";
  const description = `${round}${PROF_LABEL[prof]}国家試験の${SESSION_LABEL[p.session]}問題${p.from}〜${p.to}を、選択肢ごとの○×と理由つきで解説。${checkedAgainst}と突き合わせて確認。周辺知識と、覚え方・ひっかけ注意つき。`;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: pathOf(p) },
    openGraph: { title, description, url: pathOf(p), type: "article", siteName: SITE_NAME, locale: "ja_JP" },
    twitter: { card: "summary", title, description },
  };
}

export default async function GuidePage({ prof, params }: { prof: Prof; params: Promise<{ slug: string }> }) {
  const slug = (await params).slug;
  const p = getGuidePage(prof, slug);
  if (!p) notFound();

  // 前後の5問（同じ回・同じ午前／午後。なければ、前後の回）
  const all = listGuidePages(prof);
  const idx = all.findIndex((x) => guideSlug(x) === slug);
  const newer = idx > 0 ? all[idx - 1] : null;
  const older = idx < all.length - 1 ? all[idx + 1] : null;
  const title = titleOf(p);
  const registerHref = `/register?utm_source=kokushi-guide&utm_medium=web&utm_campaign=${prof}-${guideSlug(p)}`;
  const alt = PROF_BODY[prof]; // judo/anma/harikyu は、年の表記・出典団体・確認の方法がpt/ot/stと異なる

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Article", headline: title, inLanguage: "ja", datePublished: p.checked_on, dateModified: p.checked_on, mainEntityOfPage: `${SITE_URL}${pathOf(p)}`, author: { "@type": "Organization", name: SITE_NAME }, publisher: { "@type": "Organization", name: SITE_NAME } },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: SITE_NAME, item: `${SITE_URL}/` },
          { "@type": "ListItem", position: 2, name: `${PROF_LABEL[prof]}国家試験 過去問`, item: `${SITE_URL}/kokushi` },
          { "@type": "ListItem", position: 3, name: title, item: `${SITE_URL}${pathOf(p)}` },
        ],
      },
    ],
  };

  return (
    <main className="min-h-screen bg-[#fafafa] px-5 py-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(jsonLd) }} />
      <article className="mx-auto max-w-3xl">
        <nav aria-label="パンくず" className="text-xs text-gray-500">
          <Link href="/" className="underline">{SITE_NAME}</Link> › <Link href="/kokushi" className="underline">{PROF_LABEL[prof]}国家試験 過去問</Link> › 第{p.exam}回
        </nav>
        <h1 className="mt-3 text-2xl font-black leading-snug text-gray-900 sm:text-3xl">{title}</h1>
        <p className="mt-2 text-sm leading-7 text-gray-700">
          {alt ? `第${p.exam}回` : `${examYear(p.exam)}年に実施された第${p.exam}回`}{PROF_LABEL[prof]}国家試験の、{SESSION_LABEL[p.session]}問題{p.from}〜{p.to}です。まず自分で解いて、「答えと解説」を開いてください。各問題に、選択肢ごとの理由と、ここも覚えたい周辺知識を付けました。
        </p>

        {p.questions.some((q) => q.status === "hold") && (
          <p className="mt-4 rounded-2xl border border-red-300 bg-red-50 p-3 text-sm font-bold text-red-800">
            【確認用の表示】保留の問題があります（{p.questions.filter((q) => q.status === "hold").map((q) => q.no).join("・")}）。この状態では公開されません。
          </p>
        )}
        <ul className="mt-4 flex flex-wrap gap-2 text-xs font-bold">
          {p.questions.map((q) => (
            <li key={q.no}><a href={`#q${q.no}`} className="inline-flex min-h-9 items-center rounded-full border border-gray-300 bg-white px-3.5 text-gray-900">問題{q.no}</a></li>
          ))}
        </ul>

        <GuideQuestions slug={`${prof}-${guideSlug(p)}`} hasDrill={!alt} questions={p.questions} registerHref={registerHref} />

        <nav aria-label="前後のページ" className="mt-8 grid gap-2 sm:grid-cols-2">
          {older && <Link href={pathOf(older)} className="rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm font-bold text-gray-900">← {SESSION_LABEL[older.session]}問題{older.from}〜{older.to}（第{older.exam}回）</Link>}
          {newer && <Link href={pathOf(newer)} className="rounded-2xl border border-gray-200 bg-white px-4 py-3 text-right text-sm font-bold text-gray-900 sm:col-start-2">{SESSION_LABEL[newer.session]}問題{newer.from}〜{newer.to}（第{newer.exam}回） →</Link>}
        </nav>

        <section className="mt-8 rounded-2xl bg-gray-100 px-4 py-3 text-[11px] leading-6 text-gray-600">
          {alt ? (
            <p>
              問題の出典：
              {(p.source_question_urls ?? []).map((u, i) => (
                <span key={u}>
                  {i > 0 && "、"}
                  <a href={u} target="_blank" rel="noopener noreferrer" className="break-all underline">問題冊子</a>
                </span>
              ))}
              {" / "}
              正答の出典：<a href={p.source_url} target="_blank" rel="noopener noreferrer" className="break-all underline">{p.source_url}</a>
              （{alt}）を加工して作成。{alt}が作成したものではありません。
            </p>
          ) : (
            <p>
              問題・正答の出典：厚生労働省ホームページ「第{p.exam}回理学療法士国家試験、第{p.exam}回作業療法士国家試験の問題および正答について」（<a href={p.source_url} target="_blank" rel="noopener noreferrer" className="break-all underline">{p.source_url}</a>）を加工して作成。厚生労働省が作成したものではありません。
            </p>
          )}
          <p className="mt-1">
            {alt ? "解説は、法令・学会ガイドライン・教科書・公的統計など一次資料と照らして作成・確認しています。" : "解説は、AI（人工知能）が複数の資料と照らして作成・確認しています。"}
            誤りに気づいたら、<Link href="/contact" className="underline">お問い合わせ</Link>から教えてください。学習用の解説で、{alt ? "施術・治療" : "診断や治療"}の助言ではありません。
          </p>
        </section>

        <div className="mt-4 rounded-2xl border border-teal-200 bg-teal-50/70 p-4">
          <p className="text-sm font-black text-teal-950">✓ 突き合わせ済み（{p.checked_on} 確認）</p>
          <p className="mt-1 text-xs leading-6 text-gray-700">
            {alt ? (
              <>各問題の正答は、{alt}が公表した正答のとおりです。解説は、法令・学会ガイドライン・教科書・公的統計などの一次資料と照らして、正答と各選択肢の○×、理由づけが合うかを確認しています。各問題の「答えと解説」の中に、照合した資料の一覧があります。</>
            ) : (
              <>各問題の正答は、厚生労働省が公表した正答表のとおりです。解説は、国試解説サイトが2つ以上ある問題は2つ以上と、1つしかない問題は1つと照らし、必要に応じて公的な資料・教科書・論文も確認して、正答と各選択肢の○×、理由づけが合うかを確認しています。資料と合わない点や、原本を確認できなかった点がある問題には、解説の最初に「注意」を付けています。各問題の「答えと解説」の中に、照合した資料の一覧があります。</>
            )}
          </p>
        </div>
      </article>
    </main>
  );
}
