// 「19:00」の形の時刻を読む。形や範囲が違えば null。ほかを読み込まないので、node --test で確かめられる
export function parseReminderTime(v: string): { hour: number; minute: number } | null {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(v);
  return m ? { hour: Number(m[1]), minute: Number(m[2]) } : null;
}
