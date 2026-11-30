// 外部のAIへの送信に同意した記録（Supabase Auth の user_metadata）。サーバーと画面の両方で使うので、ほかを読み込まない
export const AI_CONSENT_KEY = "ai_consent_at";

export function hasConsentMeta(meta: unknown): boolean {
  const value = (meta as Record<string, unknown> | null | undefined)?.[AI_CONSENT_KEY];
  return typeof value === "string" && value !== "";
}
