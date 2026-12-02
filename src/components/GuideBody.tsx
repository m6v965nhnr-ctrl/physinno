import Link from "next/link";
import type { Guide } from "@/content/guides/types";
import AdUnit from "@/components/AdUnit";

export default function GuideBody({ guide }: { guide: Guide }) {
  const toc = guide.blocks.flatMap((b, i) => (b.t === "h2" ? [{ id: `s${i}`, text: b.x }] : []));
  // 長い記事は、真ん中あたりの見出しの前に、広告を1つ足す（ページ下の共通の枠とあわせて2つまで。短い記事には足さない）
  const midAt = guide.blocks.length >= 16 ? guide.blocks.findIndex((b, i) => b.t === "h2" && i >= guide.blocks.length / 2) : -1;
  return (
    <div className="space-y-4 text-sm leading-7 text-gray-700">
      {guide.verification === "summary" ? (
        <p role="note" className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs leading-5 text-amber-900">
          <span className="font-semibold">一次資料との照合は、まだ終わっていません。</span>
          この記事は、公開されている資料（学会・施設・解説サイトなど）の要約です。数値や基準は、公式の検査用紙・ガイドライン・原著論文で確認してから、臨床に使ってください。照合は、順番に進めています。
        </p>
      ) : guide.verification === "primary" ? (
        <p className="rounded-xl bg-emerald-50 p-3 text-xs leading-5 text-emerald-900">
          本文の数値・基準は、下の出典（法令・公的機関・学会のガイドラインなどの一次資料）と照合しています（{guide.checkedOn}）。
        </p>
      ) : null}
      {toc.length >= 3 && (
        <nav aria-label="このページの目次" className="rounded-xl border border-gray-200 bg-gray-50 p-4 text-xs leading-6">
          <p className="text-sm font-semibold text-gray-800">目次</p>
          <ol className="mt-1 list-decimal space-y-0.5 pl-5">
            {toc.map((t) => (
              <li key={t.id}><a href={`#${t.id}`} className="underline decoration-gray-300 underline-offset-2">{t.text}</a></li>
            ))}
          </ol>
        </nav>
      )}
      {guide.blocks.map((b, i) => {
        if (b.t === "h2" && i === midAt)
          return (
            <div key={i}>
              <AdUnit extra className="mb-4" />
              <h2 id={`s${i}`} className="scroll-mt-6 pt-4 text-lg font-bold text-gray-900">{b.x}</h2>
            </div>
          );
        if (b.t === "h2") return <h2 key={i} id={`s${i}`} className="scroll-mt-6 pt-4 text-lg font-bold text-gray-900">{b.x}</h2>;
        if (b.t === "h3") return <h3 key={i} className="pt-2 text-base font-semibold text-gray-900">{b.x}</h3>;
        if (b.t === "p") return <p key={i}>{b.x}</p>;
        if (b.t === "note") return <p key={i} className="rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-900">{b.x}</p>;
        if (b.t === "ul") return <ul key={i} className="list-disc space-y-1 pl-5">{b.items.map((x, j) => <li key={j}>{x}</li>)}</ul>;
        if (b.t === "links")
          return (
            <ul key={i} className="grid gap-2 sm:grid-cols-2">
              {b.items.map((x, j) => (
                <li key={j}>
                  <Link href={x.href} className="block rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-800 hover:border-gray-400">
                    {x.label} <span aria-hidden="true" className="text-gray-400">→</span>
                  </Link>
                </li>
              ))}
            </ul>
          );
        if (b.t !== "table") return null;
        return (
          <div key={i} className="overflow-x-auto">
            <table className="w-full min-w-[28rem] border-collapse text-left text-xs sm:text-sm">
              <thead><tr>{b.head.map((h, j) => <th key={j} className="border border-gray-200 bg-gray-50 px-3 py-2 font-semibold text-gray-900">{h}</th>)}</tr></thead>
              <tbody>{b.rows.map((r, j) => <tr key={j}>{r.map((c, k) => <td key={k} className="border border-gray-200 px-3 py-2 align-top">{c}</td>)}</tr>)}</tbody>
            </table>
          </div>
        );
      })}
      <section className="mt-6 rounded-xl border border-gray-200 bg-gray-50 p-4 text-xs leading-6 text-gray-600">
        <h2 className="text-sm font-semibold text-gray-800">出典（{guide.checkedOn} 確認）</h2>
        <ul className="mt-1 list-disc space-y-0.5 pl-5">
          {guide.sources.map((s) => (
            <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer" className="underline">{s.name}</a></li>
          ))}
        </ul>
        <p className="mt-2">編集部が、上の資料をもとに、自分の言葉でまとめた要約です。実際の臨床・算定・試験では、必ず、最新の公式資料や、使っている教科書・ガイドラインで確認してください。誤りに気づいたら、サイトの「意見箱」から教えてください。</p>
      </section>
    </div>
  );
}
