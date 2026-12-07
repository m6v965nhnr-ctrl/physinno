// Googleアドセンス。環境変数が未設定のときは、何も読み込まず、何も表示しない（審査に通って、ID を入れたときだけ動く）
export const ADSENSE_CLIENT = process.env.NEXT_PUBLIC_ADSENSE_CLIENT ?? ""; // 例: ca-pub-1234567890123456
export const ADSENSE_SLOT = process.env.NEXT_PUBLIC_ADSENSE_SLOT ?? ""; // 広告ユニットの番号
export const ADS_ENABLED = /^ca-pub-\d{10,}$/.test(ADSENSE_CLIENT);
// 広告を出さない画面（内容のないログイン・登録の画面、運営の画面、ログイン後のアプリの画面）。検索エンジンに公開している画面（robots.ts の許可）にだけ出す
export const NO_AD_PATH =
  /\/(login|register|forgot-password|reset-password)$|^\/(setup|admin|home|posts|mypage|profile|messages|following|org|scouts|groups|notifications|guest|start|ot-soudan|study)(\/|$)|^\/student(\/(?!quiz\/play(\/|$)).*)?$|^\/pts\/[^/]+\/review(\/|$)|^\/kuchikomi\/(write|mypage|[^/]+\/write)(\/|$)/;

// 画面の中に、広告を直接置いている部品（AdUnit）の数。1つでもあれば、ページ下の共通の枠は出さない（1画面に1つだけにする）
let inlineCount = 0;
const listeners = new Set<() => void>();
export const inlineAds = {
  add() {
    inlineCount++;
    listeners.forEach((f) => f());
  },
  remove() {
    inlineCount--;
    listeners.forEach((f) => f());
  },
  get: () => inlineCount,
  subscribe(f: () => void) {
    listeners.add(f);
    return () => {
      listeners.delete(f);
    };
  },
};
