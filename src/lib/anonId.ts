// いいねの重複だけを防ぐための、端末ごとのID（ログインとは無関係・ログインの有無を問わず使う）
const KEY = "relight:anon-id";

export function getAnonId(): string {
  try {
    const existing = window.localStorage.getItem(KEY);
    if (existing) return existing;
    const id = crypto.randomUUID();
    window.localStorage.setItem(KEY, id);
    return id;
  } catch {
    return crypto.randomUUID();
  }
}
