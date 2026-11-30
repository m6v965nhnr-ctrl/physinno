"use client";

import { supabase } from "@/lib/supabase";
import { askConfirm } from "@/lib/confirm";
import { notify } from "@/lib/notify";
import { AI_CONSENT_KEY, hasConsentMeta } from "@/lib/aiConsentCheck";

// 外部のAIに、本人が書いた・選んだ内容を送る前の同意（App Store審査ルール5.1.2）。
// 対象: 論文のAIモード・実習レポート支援・臨床アイデアの「AIに相談」。サーバー側でも確かめる（requireAiConsent）

export const AI_CONSENT_TEXT = `AIを使う前に、確認してください

・送る内容: あなたが入力・選択した内容（質問文と会話の流れ、検索で見つかった論文の題名と要約、実習レポートの文章、「AIに相談」で選んだ患者さんの状態）
・送り先: Google（Gemini API）
・今は無料枠のため、Googleのサービス改善に使われ、人が確認する場合があります
・患者さんや個人が分かる情報（氏名・病院名など）は入力しないでください

同意は「AIへの送信の同意」の画面で、いつでも取り消せます。`;

// 別の端末で取り消していることがあるので、毎回、サーバーの最新の記録を読む
export async function hasAiConsent(): Promise<boolean> {
  const { data } = await supabase.auth.getUser();
  return hasConsentMeta(data.user?.user_metadata);
}

export async function grantAiConsent(): Promise<string | null> {
  const { error } = await supabase.auth.updateUser({ data: { [AI_CONSENT_KEY]: new Date().toISOString() } });
  return error ? "同意を保存できませんでした。時間をおいてお試しください" : null;
}

export async function revokeAiConsent(): Promise<string | null> {
  const { error } = await supabase.auth.updateUser({ data: { [AI_CONSENT_KEY]: null } });
  return error ? "取り消せませんでした。時間をおいてお試しください" : null;
}

// AIに送る直前に呼ぶ。false なら、何も送らない
export async function ensureAiConsent(): Promise<boolean> {
  const { data } = await supabase.auth.getSession();
  // ログインしていない人は、ここでは止めない（今までどおり、サーバーが「ログインが必要」と返す）
  if (!data.session) return true;
  if (await hasAiConsent()) return true;
  if (!(await askConfirm(AI_CONSENT_TEXT, { okLabel: "同意して使う" }))) return false;
  const error = await grantAiConsent();
  if (error) {
    notify(error);
    return false;
  }
  return true;
}
