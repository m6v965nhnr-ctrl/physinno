import { readFileSync } from "node:fs";

// でぐちのOT相談室の分析ページ（/ot-soudan/stats）が読む数字。自分たちのデータベース（Supabase）の関数 ot_soudan_stats から取る。
// 鍵（key）が合わないと、関数は null を返す（= ページは404）。Vercelのトークンは不要。データの意味は docs/OPERATIONS.md を参照。
type Named = { name: string; value: number };

export type OtStats = {
  views: number; // ページの閲覧数（開いた回数）
  visitors: number; // 見た人（ブラウザのタブごと・重複なし）
  clicks: number; // LINEボタンのクリック数
  clickers: number; // 押した人（同上）
  daily: { date: string; views: number; clicks: number }[]; // 日本時間の日付ごと
  places: Named[]; // 上のボタン・下のボタン
  sources: { from: string; views: number; clicks: number }[]; // バナー・メニューなど、どこから来たか
  referrers: Named[];
  devices: Named[];
  hours: number[]; // 日本時間の0〜23時ごとの閲覧数（直近7日）
  sample?: boolean; // 画面確認用の見本データ
};

// 鍵が違うときは null
export async function loadOtStats(key: string, days: number): Promise<OtStats | null> {
  if (process.env.OT_SOUDAN_STATS_FIXTURE && process.env.NODE_ENV !== "production") {
    return key === process.env.OT_SOUDAN_STATS_KEY ? { ...(JSON.parse(readFileSync(process.env.OT_SOUDAN_STATS_FIXTURE, "utf8")) as OtStats), sample: true } : null;
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) throw new Error("データベースの設定がありません");
  const res = await fetch(`${url}/rest/v1/rpc/ot_soudan_stats`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: anon, Authorization: `Bearer ${anon}` },
    body: JSON.stringify({ p_key: key, p_days: days }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`集計を読み込めませんでした（${res.status}）`);
  return (await res.json()) as OtStats | null;
}
