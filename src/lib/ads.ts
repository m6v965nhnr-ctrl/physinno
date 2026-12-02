// Googleアドセンス。環境変数が未設定のときは、何も読み込まず、何も表示しない（審査に通って、ID を入れたときだけ動く）
export const ADSENSE_CLIENT = process.env.NEXT_PUBLIC_ADSENSE_CLIENT ?? ""; // 例: ca-pub-1234567890123456
export const ADSENSE_SLOT = process.env.NEXT_PUBLIC_ADSENSE_SLOT ?? ""; // 広告ユニットの番号
export const ADS_ENABLED = /^ca-pub-\d{10,}$/.test(ADSENSE_CLIENT);
// 広告を出さない画面（内容のないログイン・登録の画面と、運営の画面）
export const NO_AD_PATH = /\/(login|register|forgot-password|reset-password)$|^\/(setup|admin)(\/|$)/;
