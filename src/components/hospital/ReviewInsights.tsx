// 施設ページの「リハ職の数字」と「職種ごとに比べる」。回答がないときは、何も出さない
import { PROFESSION_LABEL, type Profession } from "@/lib/account";
import { recordLabel, unitLabel, type GroupScore, type RehabCount } from "@/lib/reviewItems";

export function RehabNumbers({ rows }: { rows: RehabCount[] }) {
  const blocks = ([["units", "1日の単位数", unitLabel], ["record", "記録を書く時間", recordLabel]] as const)
    .map(([kind, title, label]) => ({ title, list: rows.filter((r) => r.kind === kind && label(r.value)).map((r) => ({ text: label(r.value) as string, n: r.n })) }))
    .filter((b) => b.list.length > 0);
  if (!blocks.length) return null;
  return (
    <div className="mt-4">
      <h3 className="text-sm font-semibold text-gray-900">リハ職の数字</h3>
      <dl className="mt-2 grid gap-2 sm:grid-cols-2">
        {blocks.map((b) => (
          <div key={b.title} className="rounded-2xl bg-gray-50 px-3 py-2">
            <dt className="text-[11px] text-gray-500">{b.title}</dt>
            {b.list.map((x) => (
              <dd key={x.text} className="flex items-baseline justify-between gap-2 text-sm font-semibold text-gray-900">
                {x.text}
                <span className="text-[11px] font-normal text-gray-500">{x.n}件</span>
              </dd>
            ))}
          </div>
        ))}
      </dl>
    </div>
  );
}

const PROFESSIONS: Profession[] = ["pt", "ot", "st"];

export function ProfessionCompare({ scores, items }: { scores: GroupScore[]; items: { key: string; label: string }[] }) {
  const cols = PROFESSIONS.map((p) => ({ p, n: scores.find((s) => s.grp === p && s.item === "overall_score")?.n ?? 0 })).filter((c) => c.n > 0);
  if (!cols.length) return null;
  const value = (p: Profession, key: string) => scores.find((s) => s.grp === p && s.item === key)?.avg_score;
  const rows = items.filter((i) => cols.some((c) => value(c.p, i.key) != null));
  return (
    <div className="mt-4">
      <h3 className="text-sm font-semibold text-gray-900">職種ごとに比べる</h3>
      <table className="mt-2 w-full table-fixed text-center text-xs">
        <thead>
          <tr className="border-b border-gray-200">
            <th scope="col" className="w-2/5 py-1.5 text-left font-semibold text-gray-500">項目（10点満点）</th>
            {cols.map((c) => (
              <th key={c.p} scope="col" className="py-1.5 font-bold text-gray-900">
                {PROFESSION_LABEL[c.p]}
                <span className="block text-[10px] font-normal text-gray-500">{c.n}件</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((i) => {
            const best = Math.max(...cols.map((c) => value(c.p, i.key) ?? 0));
            return (
              <tr key={i.key} className="border-b border-gray-100">
                <th scope="row" className="py-1.5 text-left font-normal text-gray-700">{i.label}</th>
                {cols.map((c) => {
                  const v = value(c.p, i.key);
                  return (
                    <td key={c.p} className={`py-1.5 ${cols.length > 1 && v === best ? "font-extrabold text-gray-900" : "text-gray-700"}`}>
                      {v == null ? "—" : v.toFixed(1)}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="mt-1.5 text-[11px] leading-4 text-gray-500">
        {cols.length > 1 ? "太い数字は、その項目でいちばん高い職種です。" : "ほかの職種の口コミが集まると、並べて比べられます。"}職種を隠して投稿した口コミは、ここには入りません。件数が少ないうちは、参考にしてください。
      </p>
    </div>
  );
}
