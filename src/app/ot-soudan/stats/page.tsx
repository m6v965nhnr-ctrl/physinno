import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createHash, timingSafeEqual } from "node:crypto";
import { loadOtStats, type OtStats } from "@/lib/otSoudanStats";

// でぐちさん専用の分析ページ。URLの鍵（key）が合うときだけ開く（合わない・鍵が未設定のときは、ページが無いのと同じ「404」）。検索には出さない。
export const metadata: Metadata = { title: "でぐちのOT相談室｜分析", robots: { index: false, follow: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

const PERIODS = [7, 30, 90];
const SOURCE_LABEL: Record<string, string> = {
  "banner-top": "Re:lightトップのバナー",
  "banner-home": "アプリのホームのバナー",
  "banner-paper": "論文検索のバナー",
  "banner-kuchikomi": "リハ職の本音のバナー",
  "banner-nintei": "資格チェックリストのバナー",
  menu: "3本線メニュー",
  footer: "ページ下のリンク",
  direct: "リンク以外（検索・直接・SNSなど）",
  other: "その他の印",
};
const DEVICE_LABEL: Record<string, string> = { mobile: "スマホ", desktop: "パソコン", tablet: "タブレット" };

const same = (a: string, b: string) => {
  const h = (s: string) => createHash("sha256").update(s).digest();
  return timingSafeEqual(h(a), h(b));
};
const pct = (a: number, b: number) => (b > 0 ? `${((a / b) * 100).toFixed(1)}%` : "—");
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

function Card({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-4">
      <p className="text-xs font-bold text-gray-500">{label}</p>
      <p className="mt-1 text-3xl font-bold tracking-tight text-gray-900">{value}</p>
      {sub && <p className="mt-0.5 text-[11px] text-gray-500">{sub}</p>}
    </div>
  );
}

function Section({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-4">
      <h2 className="text-sm font-bold text-gray-900">{title}</h2>
      {note && <p className="mt-0.5 text-[11px] leading-4 text-gray-500">{note}</p>}
      <div className="mt-3">{children}</div>
    </section>
  );
}

function Bars({ rows, empty = "まだデータがありません" }: { rows: { label: string; value: number; right?: string }[]; empty?: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (rows.length === 0) return <p className="text-xs text-gray-500">{empty}</p>;
  return (
    <ul className="space-y-2.5">
      {rows.map((r) => (
        <li key={r.label}>
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-xs">
            <span className="min-w-0 break-words text-gray-800">{r.label}</span>
            <span className="font-bold tabular-nums text-gray-900">{r.right ?? r.value}</span>
          </div>
          <div className="mt-1 h-2 rounded-full bg-gray-100">
            <div className="h-2 rounded-full bg-[#4a7c59]" style={{ width: `${(r.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function Daily({ daily }: { daily: OtStats["daily"] }) {
  const max = Math.max(1, ...daily.map((d) => d.views));
  return (
    <>
      <div className="flex h-28 items-end gap-px" role="img" aria-label="日ごとの閲覧数とLINEクリック数">
        {daily.map((d) => (
          <div key={d.date} className="relative flex h-full flex-1 items-end" title={`${d.date}  閲覧 ${d.views}・クリック ${d.clicks}`}>
            <div className="w-full rounded-t-sm bg-[#bcd5c3]" style={{ height: `${(d.views / max) * 100}%` }} />
            {d.clicks > 0 && <div className="absolute bottom-0 w-full rounded-t-sm bg-[#4a7c59]" style={{ height: `${Math.max(4, (d.clicks / max) * 100)}%` }} />}
          </div>
        ))}
      </div>
      <p className="mt-2 flex flex-wrap items-center gap-x-3 text-[11px] text-gray-500">
        <span><i className="mr-1 inline-block h-2 w-2 rounded-sm bg-[#bcd5c3]" />閲覧</span>
        <span><i className="mr-1 inline-block h-2 w-2 rounded-sm bg-[#4a7c59]" />LINEクリック</span>
        <span className="ml-auto">{daily[0]?.date.slice(5)} 〜 {daily[daily.length - 1]?.date.slice(5)}</span>
      </p>
    </>
  );
}

export default async function OtSoudanStatsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const key = one(sp.key) ?? "";
  const expected = process.env.OT_SOUDAN_STATS_KEY ?? "";
  if (!expected || !key || !same(key, expected)) notFound();
  const days = PERIODS.includes(Number(one(sp.days))) ? Number(one(sp.days)) : 30;

  let stats: OtStats | null = null;
  let error = "";
  try {
    stats = await loadOtStats(days);
  } catch (e) {
    error = e instanceof Error ? e.message : "読み込めませんでした";
  }

  return (
    <main className="mx-auto min-h-screen min-w-0 max-w-4xl bg-[#f6fbfc] px-4 pb-16 pt-6 text-gray-900">
      <h1 className="text-lg font-bold">でぐちのOT相談室｜分析</h1>
      <p className="mt-1 text-xs text-gray-500">相談室のページの閲覧数と、LINEボタンのクリック数です。</p>

      <nav className="mt-4 flex gap-2" aria-label="期間">
        {PERIODS.map((p) => (
          <Link key={p} href={`/ot-soudan/stats?key=${encodeURIComponent(key)}&days=${p}`} className={`rounded-full px-4 py-2 text-xs font-bold ${p === days ? "bg-[#4a7c59] !text-white" : "border border-gray-300 bg-white text-gray-800"}`}>
            直近{p}日
          </Link>
        ))}
      </nav>

      {error && <p className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</p>}
      {stats?.sample && <p className="mt-4 rounded-xl bg-amber-50 p-3 text-xs text-amber-900">※ 画面確認用の見本データです（本物の数字ではありません）。</p>}

      {stats && (
        <>
          <div className="mt-4 grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-3 md:grid-cols-4">
            <Card label="ページの閲覧数" value={stats.views} sub={`見た人 ${stats.visitors}人`} />
            <Card label="LINEボタンのクリック" value={stats.clicks} sub={`押した人 ${stats.clickers}人`} />
            <Card label="クリック率" value={pct(stats.clicks, stats.views)} sub="クリック ÷ 閲覧" />
            <Card label="見た人のうち押した人" value={pct(stats.clickers, stats.visitors)} sub="押した人 ÷ 見た人" />
          </div>

          <Section title="日ごとの推移" note="1日の区切りは、日本時間の朝9時です（Vercelの集計の仕様）。">
            <Daily daily={stats.daily} />
          </Section>

          <Section title="どこから来たか（バナー・メニュー別）" note="相談室のページが開かれた回数と、そのうちLINEが押された回数です。">
            <Bars
              rows={stats.sources.map((s) => ({ label: SOURCE_LABEL[s.from] ?? s.from, value: s.views, right: `閲覧${s.views}・クリック${s.clicks}（${pct(s.clicks, s.views)}）` }))}
            />
          </Section>

          <Section title="ボタンの位置別" note="上＝キャッチコピーの下のボタン／下＝ページの最後のボタン。">
            <Bars rows={stats.places.map((p) => ({ label: p.name === "hero" ? "上のボタン" : p.name === "bottom" ? "下のボタン" : p.name, value: p.value, right: `${p.value}回（${pct(p.value, stats.clicks)}）` }))} />
          </Section>

          <Section title="外からの流入元（リンク元のサイト）" note="検索やSNSなど。「直接・不明」は、リンク元が分からないものです。">
            <Bars rows={stats.referrers.map((r) => ({ label: r.name || "直接・不明（サイト内の移動も含む）", value: r.value }))} />
          </Section>

          <Section title="何時ごろ見られているか" note="日本時間・直近7日の合計（閲覧数）。">
            <div className="flex h-20 items-end gap-px">
              {stats.hours.map((v, h) => (
                <div key={h} className="flex h-full flex-1 items-end" title={`${h}時 ${v}回`}>
                  <div className="w-full rounded-t-sm bg-[#4a7c59]" style={{ height: `${(v / Math.max(1, ...stats.hours)) * 100}%` }} />
                </div>
              ))}
            </div>
            <p className="mt-1 flex justify-between text-[10px] text-gray-500"><span>0時</span><span>6時</span><span>12時</span><span>18時</span><span>24時</span></p>
          </Section>

          <div className="grid grid-cols-[minmax(0,1fr)] gap-0 sm:grid-cols-2 sm:gap-4">
            <Section title="端末">
              <Bars rows={stats.devices.map((d) => ({ label: DEVICE_LABEL[d.name] ?? d.name, value: d.value, right: `${d.value}（${pct(d.value, stats!.views)}）` }))} />
            </Section>
            <Section title="国・地域">
              <Bars rows={stats.countries.slice(0, 5).map((c) => ({ label: c.name === "JP" ? "日本" : c.name, value: c.value }))} />
            </Section>
          </div>

          <p className="mt-6 text-[11px] leading-5 text-gray-500">
            数字は、Vercelのアクセス集計（Cookieなし・個人を特定しない）です。反映には数分かかることがあります。LINEの友だち追加数は、LINE公式アカウントの管理画面で見られます（ここには出ません）。
          </p>
        </>
      )}
    </main>
  );
}
