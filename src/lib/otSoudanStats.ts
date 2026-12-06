import { readFileSync } from "node:fs";
import { OT_CLICK_EVENT, OT_VIEW_EVENT } from "@/lib/otSoudan";

// でぐちのOT相談室の分析ページ（/ot-soudan/stats）が読む数字。Vercel Web Analytics の公式API（/v1/query/web-analytics）から取る。
// 必要な環境変数: VERCEL_ACCESS_TOKEN（Vercelのトークン）。データの意味は docs/OPERATIONS.md を参照。
const API = "https://api.vercel.com/v1/query/web-analytics";
const PROJECT_ID = "prj_PGCaWITBK4kxS7ar1xVzbP8mFiS7";
const PATH_FILTER = "requestPath eq '/ot-soudan'";
const CLICK_FILTER = `eventName eq '${OT_CLICK_EVENT}'`;
const VIEW_FILTER = `eventName eq '${OT_VIEW_EVENT}'`;
const HOUR_MS = 3600_000;

type Row = Record<string, string | number>;
type Named = { name: string; value: number };

export type OtStats = {
  views: number; // ページの閲覧数
  visitors: number; // 見た人（重複なし）
  clicks: number; // LINEボタンのクリック数
  clickers: number; // 押した人
  daily: { date: string; views: number; clicks: number }[]; // 1日 = 日本時間の朝9時〜翌朝9時（Vercelの日付の区切りが、世界標準時のため）
  places: Named[]; // 上のボタン・下のボタン
  sources: { from: string; views: number; clicks: number }[]; // バナー・メニューなど、どこから来たか
  referrers: Named[];
  devices: Named[];
  countries: Named[];
  hours: number[]; // 日本時間の0〜23時ごとの閲覧数（直近7日）
  sample?: boolean; // 画面確認用の見本データ
};

async function query(kind: "visits" | "events", by: string, since: Date, until: Date, filter: string): Promise<Row[]> {
  const token = process.env.VERCEL_ACCESS_TOKEN;
  if (!token) throw new Error("VERCEL_ACCESS_TOKEN が未設定です");
  const url = `${API}/${kind}/aggregate?${new URLSearchParams({ projectId: PROJECT_ID, by, since: since.toISOString(), until: until.toISOString(), limit: "100", filter })}`;
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
  if (!res.ok) throw new Error(`Vercelの集計に接続できませんでした（${res.status}）`);
  return ((await res.json()) as { data?: Row[] }).data ?? [];
}

const num = (v: unknown) => Number(v) || 0;
const named = (rows: Row[], key: string, valueKey: string): Named[] =>
  rows.map((r) => ({ name: String(r[key] ?? ""), value: num(r[valueKey]) })).filter((r) => r.value > 0).sort((a, b) => b.value - a.value);

export async function loadOtStats(days: number): Promise<OtStats> {
  if (process.env.OT_SOUDAN_STATS_FIXTURE && process.env.NODE_ENV !== "production") {
    return { ...(JSON.parse(readFileSync(process.env.OT_SOUDAN_STATS_FIXTURE, "utf8")) as OtStats), sample: true };
  }
  const until = new Date();
  const since = new Date(Date.now() - days * 24 * HOUR_MS);
  // 時間帯は、直近7日。1回の取得は100件までなので、84時間ずつ2回に分ける
  const hourEnd = Date.now();
  const hourMid = hourEnd - 84 * HOUR_MS;
  const hourStart = hourEnd - 168 * HOUR_MS;
  const [total, dayViews, dayClicks, clickTotal, places, viewFrom, clickFrom, referrers, devices, countries, h1, h2] = await Promise.all([
    query("visits", "requestPath", since, until, PATH_FILTER),
    query("visits", "day", since, until, PATH_FILTER),
    query("events", "day", since, until, CLICK_FILTER),
    query("events", "eventName", since, until, CLICK_FILTER),
    query("events", "eventData/place", since, until, CLICK_FILTER),
    query("events", "eventData/from", since, until, VIEW_FILTER),
    query("events", "eventData/from", since, until, CLICK_FILTER),
    query("visits", "referrerHostname", since, until, PATH_FILTER),
    query("visits", "deviceType", since, until, PATH_FILTER),
    query("visits", "country", since, until, PATH_FILTER),
    query("visits", "hour", new Date(hourStart), new Date(hourMid), PATH_FILTER),
    query("visits", "hour", new Date(hourMid), new Date(hourEnd), PATH_FILTER),
  ]);

  const byDate = new Map<string, { views: number; clicks: number }>();
  const slot = (iso: unknown) => {
    const d = String(iso).slice(0, 10);
    if (!byDate.has(d)) byDate.set(d, { views: 0, clicks: 0 });
    return byDate.get(d)!;
  };
  dayViews.forEach((r) => (slot(r.timestamp).views += num(r.pageviews)));
  dayClicks.forEach((r) => (slot(r.timestamp).clicks += num(r.count)));

  const hours = Array<number>(24).fill(0);
  [...h1, ...h2].forEach((r) => {
    const jst = new Date(new Date(String(r.timestamp)).getTime() + 9 * HOUR_MS).getUTCHours();
    hours[jst] += num(r.pageviews);
  });

  const sources = new Map<string, { views: number; clicks: number }>();
  const src = (k: string) => sources.get(k) ?? sources.set(k, { views: 0, clicks: 0 }).get(k)!;
  viewFrom.forEach((r) => (src(String(r["eventData/from"] ?? "direct")).views += num(r.count)));
  clickFrom.forEach((r) => (src(String(r["eventData/from"] ?? "direct")).clicks += num(r.count)));

  return {
    views: num(total[0]?.pageviews),
    visitors: num(total[0]?.visitors),
    clicks: num(clickTotal[0]?.count),
    clickers: num(clickTotal[0]?.visitors),
    daily: [...byDate].sort(([a], [b]) => a.localeCompare(b)).map(([date, v]) => ({ date, ...v })),
    places: named(places, "eventData/place", "count"),
    sources: [...sources].map(([from, v]) => ({ from, ...v })).sort((a, b) => b.views + b.clicks - (a.views + a.clicks)),
    referrers: named(referrers, "referrerHostname", "pageviews"),
    devices: named(devices, "deviceType", "pageviews"),
    countries: named(countries, "country", "pageviews"),
    hours,
  };
}
