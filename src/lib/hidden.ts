"use client";

import { useSyncExternalStore } from "react";
import { supabase } from "@/lib/supabase";
import { createHiddenStore } from "@/lib/hiddenStore";
import type { ReportTargetType } from "@/lib/reports";

// 「この投稿を表示しない」。本人の画面から、その1件だけを隠す（投稿者は分からないままでよい）

const store = createHiddenStore(async () => {
  const { data: auth } = await supabase.auth.getSession();
  if (!auth.session) return [];
  const { data, error } = await supabase.from("user_hidden_items").select("target_type, target_id").limit(1000);
  if (error) throw error;
  return (data ?? []).map((r) => `${r.target_type}:${r.target_id}`);
});

if (typeof window !== "undefined") {
  let userId: string | null | undefined;
  supabase.auth.onAuthStateChange((_event, session) => {
    const next = session?.user.id ?? null;
    if (userId !== undefined && userId !== next) {
      // このコールバックの中で Supabase を呼ぶと固まるため、次の順番に回す
      setTimeout(() => store.reset(), 0);
    }
    userId = next;
  });
}

export function useIsHidden(type: ReportTargetType, id: string): boolean {
  return useSyncExternalStore(
    store.subscribe,
    () => store.has(`${type}:${id}`),
    () => false
  );
}

// 戻り値: エラーメッセージ（成功なら null）。同じものをもう一度隠しても成功
export async function hideItem(type: ReportTargetType, id: string): Promise<string | null> {
  const { error } = await supabase.from("user_hidden_items").insert({ target_type: type, target_id: id });
  if (error && error.code !== "23505") return "表示しない設定にできませんでした。時間をおいてお試しください";
  store.add(`${type}:${id}`);
  return null;
}

export async function countHidden(): Promise<number> {
  const { count } = await supabase.from("user_hidden_items").select("target_id", { count: "exact", head: true });
  return count ?? 0;
}

export async function unhideAll(): Promise<string | null> {
  const { data: auth } = await supabase.auth.getSession();
  if (!auth.session) return "ログインが必要です";
  const { error } = await supabase.from("user_hidden_items").delete().eq("user_id", auth.session.user.id);
  if (error) return "元に戻せませんでした。時間をおいてお試しください";
  store.reset();
  return null;
}
