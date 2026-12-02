// 単体サイト（本音・論文検索・資格チェックリスト）の「ホーム画面に追加可能！」から、アプリのログインを通って、追加の案内を出すための目印。
// バナーを押した人が、未ログインなら、目印を残してアプリのログイン画面へ。ログインしたあとの最初の画面で、案内を1回だけ出す。
// 新規登録のメール確認などで、別のタブになることがあるので、sessionStorage でなく localStorage に、6時間だけ残す。
const KEY = "relight-install-after-login";
const MAX_AGE_MS = 6 * 60 * 60 * 1000;

export const INSTALL_GUIDE_EVENT = "relight-install-guide";

// 認証・初期設定の途中の画面と、単体サイトのログイン・登録の画面では、案内を出さない（ログインしたあとの画面で出す）
export const NO_GUIDE_PATH = /^\/(?:login|register|setup|forgot-password|reset-password|welcome)(?:\/|$)|^\/(?:kuchikomi|nintei|paper-search)\/(?:login|register|forgot-password|welcome)(?:\/|$)/;

export function rememberInstallGuide(now = Date.now()) {
  try {
    localStorage.setItem(KEY, String(now));
  } catch {
    // 保存できない環境では、ログイン後の案内は出ない（バナーのボタンは、ログイン画面へ進む）
  }
}

export function hasInstallGuide(now = Date.now()) {
  try {
    const t = Number(localStorage.getItem(KEY));
    return t > 0 && t <= now && now - t < MAX_AGE_MS;
  } catch {
    return false;
  }
}

export function clearInstallGuide() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // 消せなくても、案内は6時間で出なくなる
  }
}

export function openInstallGuide() {
  window.dispatchEvent(new Event(INSTALL_GUIDE_EVENT));
}
