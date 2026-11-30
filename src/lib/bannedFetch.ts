// 禁止語の仕組み（supabase/migrations/20261230_banned_words.sql）で保存が断られたら、理由を知らせる。
// 投稿の画面は多く、それぞれ「投稿できませんでした」としか出さないため、通信の出口の1か所で知らせる。
export const BANNED_WORD_MESSAGE = "不適切な表現が含まれているため、投稿できません";

export function createBannedWordFetch(fetchImpl: typeof fetch, onBanned: (message: string) => void): typeof fetch {
  return async (input, init) => {
    const res = await fetchImpl(input, init);
    if (res.status === 400) {
      const body = await res.clone().json().catch(() => null);
      if (body?.message === BANNED_WORD_MESSAGE) onBanned(BANNED_WORD_MESSAGE);
    }
    return res;
  };
}
