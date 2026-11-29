// 利用者が登録した「公式サイト」などを、リンクにしてよい形にする。http / https だけ（javascript: などはリンクにしない）
export function webUrl(value: string | null | undefined): string | undefined {
  const s = (value ?? "").trim();
  if (!s) return undefined;
  if (/^https?:\/\//i.test(s)) return s;
  return /^[a-z][a-z0-9+.-]*:/i.test(s) ? undefined : `https://${s}`;
}
