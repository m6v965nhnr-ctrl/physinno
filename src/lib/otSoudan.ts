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

// 自分たちのデータベース（Supabase）にも数える。Vercelのトークンなしで、分析ページ /ot-soudan/stats が読むため。
// 送るのは、種類（view/click）・どこから来たか・ボタンの位置・リンク元のサイト名・端末の種類・この閲覧だけの乱数（sid）だけ。個人を特定する情報は送らない。
const SID_KEY = "ot-sid";

function deviceKind(): "mobile" | "tablet" | "desktop" {
  const ua = navigator.userAgent;
  if (/iPad|Tablet/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua))) return "tablet";
  return /Mobi|iPhone|Android/i.test(ua) ? "mobile" : "desktop";
}

export function logOt(kind: "view" | "click", place?: "hero" | "bottom") {
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    // 開発中・ロボットの閲覧は数えない（shortcut: 簡易判定。巧妙なロボットは混ざる）
    if (!url || !key || location.hostname === "localhost" || navigator.webdriver || /bot|crawl|spider|headless|lighthouse|preview/i.test(navigator.userAgent)) return;
    let sid = sessionStorage.getItem(SID_KEY);
    if (!sid) sessionStorage.setItem(SID_KEY, (sid = crypto.randomUUID().replace(/-/g, "").slice(0, 24)));
    let referrer = "";
    if (document.referrer) {
      const h = new URL(document.referrer).hostname;
      if (h !== location.hostname) referrer = h;
    }
    void fetch(`${url}/rest/v1/rpc/ot_soudan_log`, {
      method: "POST",
      keepalive: true,
      headers: { "Content-Type": "application/json", apikey: key, Authorization: `Bearer ${key}` },
      body: JSON.stringify({ p_kind: kind, p_from: currentOtFrom(), p_place: place ?? null, p_referrer: referrer, p_device: deviceKind(), p_sid: sid }),
    }).catch(() => {});
  } catch {
    // 数えられなくても、ページの動作には影響させない
  }
}
