// でぐちのOT相談室の、公式LINEへのリンク（外部）
export const OT_SOUDAN_LINE_URL = "https://line.me/R/ti/p/@519fnawq";

// アクセス集計のイベント名（分析ページ /ot-soudan/stats も、この名前で読む）
export const OT_VIEW_EVENT = "ot_soudan_view";
export const OT_CLICK_EVENT = "ot_soudan_line_click";

// 「どこから来たか」（バナー・メニューなど）。Vercelの標準のUTM集計は有料プランのため、イベントに載せて自分たちで数える。
// リンクの utm_source を、その閲覧の間だけ（sessionStorage）覚える。閉じると消える。
const FROM_KEY = "ot-from";

export function rememberOtFrom(): string {
  try {
    const raw = new URLSearchParams(location.search).get("utm_source");
    // 公開のリンクなので、決まった形（英小文字・数字・ハイフン）以外は、そのまま使わない
    if (raw) sessionStorage.setItem(FROM_KEY, /^[a-z0-9-]{1,30}$/.test(raw) ? raw : "other");
    return sessionStorage.getItem(FROM_KEY) ?? "direct";
  } catch {
    return "direct";
  }
}

export function currentOtFrom(): string {
  try {
    return sessionStorage.getItem(FROM_KEY) ?? "direct";
  } catch {
    return "direct";
  }
}
