// Re:light の外に出している単体サイト（リハ職の本音・論文検索・資格チェックリスト）の違いを、ここにまとめる。
// 登録・ログイン・ヘッダーのメニューは、同じ部品を使う。アカウントとデータは、Re:light と共通

export type SiteKey = "kuchikomi" | "paper" | "nintei";

export type StandaloneSite = {
  key: SiteKey;
  base: string;
  brand: string;
  utm: string; // 登録の出どころの印
  cta: { href: string; label: string }; // ヘッダーの、いちばん目立つボタン
  menu: { href: string; label: string }[]; // このサイトの中のページ（3本線のメニュー）
  registerLead: string;
};

export const SITES: Record<SiteKey, StandaloneSite> = {
  kuchikomi: {
    key: "kuchikomi",
    base: "/kuchikomi",
    brand: "リハ職の本音",
    utm: "kuchikomi",
    cta: { href: "/kuchikomi/write", label: "口コミを書く" },
    menu: [{ href: "/kuchikomi/write", label: "口コミを書く" }, { href: "/kuchikomi/ranking", label: "項目ごとのランキング" }],
    registerLead: "無料・約1分で登録できます。登録のあと、そのまま口コミを書けます。",
  },
  paper: {
    key: "paper",
    base: "/paper-search",
    brand: "リハ職の論文検索",
    utm: "paper-site",
    cta: { href: "/paper-search#search", label: "論文を探す" },
    menu: [{ href: "/paper-search#search", label: "論文を探す" }, { href: "/paper-search/topics", label: "テーマから探す" }],
    registerLead: "無料・約1分で登録できます。登録すると、回数の制限なしで検索でき、論文を保存できます。",
  },
  nintei: {
    key: "nintei",
    base: "/nintei",
    brand: "リハ職の資格チェックリスト",
    utm: "nintei",
    cta: { href: "/nintei/mypage", label: "進捗を見る" },
    menu: [{ href: "/nintei/mypage", label: "自分の進捗" }, { href: "/certified-pt", label: "認定理学療法士ガイド" }],
    registerLead: "無料・約1分で登録できます。登録すると、認定の取得や更新まで「あと何をすればいいか」を記録できます。",
  },
};

// どのサイトからでも、3本線のメニューで行き来できる
export const CROSS_LINKS: { href: string; label: string }[] = [
  { href: "/kuchikomi", label: "リハ職の本音（職場の口コミ）" },
  { href: "/paper-search", label: "リハ職の論文検索" },
  { href: "/nintei", label: "リハ職の資格チェックリスト" },
  { href: "/ot-soudan?utm_source=menu&utm_medium=web&utm_campaign=ot-soudan", label: "でぐちのOT相談室（OT向け個別相談）" },
  { href: "/", label: "Re:light（アプリ）" },
];

export function siteRegisterHref(site: StandaloneSite) {
  return `${site.base}/register?utm_source=${site.utm}&utm_medium=web&utm_campaign=${site.utm}`;
}

// このサイトの中のパスか（ログインのあと、ほかの画面へは戻さない）
export function isPathOfSite(site: StandaloneSite, path: string) {
  return path === site.base || path.startsWith(`${site.base}/`) || path.startsWith(`${site.base}?`) || path.startsWith(`${site.base}#`);
}

// 単体サイトの中にいる人は、Re:light の画面（初回の入力など）へ移さない
export function isStandalonePath(path: string) {
  return Object.values(SITES).some((s) => isPathOfSite(s, path));
}
