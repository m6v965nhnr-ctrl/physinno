"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { notify } from "@/lib/notify";

// 口コミを書いた職場への質問を、メールで受け取るかの設定
export default function QuestionMailSetting() {
  const [state, setState] = useState<{ all: boolean; on: boolean } | null>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.rpc("get_my_email_notification_settings");
      const row = (Array.isArray(data) ? data[0] : data) as { enabled: boolean; kinds: Record<string, boolean> } | undefined;
      if (row) setState({ all: row.enabled ?? true, on: row.kinds?.workplace_question ?? true });
    })();
  }, []);

  if (!state) return null;

  async function change(on: boolean) {
    setState((s) => s && { ...s, on });
    const { error } = await supabase.rpc("set_my_email_notification_kind", { p_kind: "workplace_question", p_enabled: on });
    if (error) {
      setState((s) => s && { ...s, on: !on });
      notify("設定を保存できませんでした。もう一度お試しください");
    }
  }

  return (
    <section className="rounded-2xl bg-white p-4">
      <label className="flex items-start gap-2 text-sm text-gray-900">
        <input type="checkbox" checked={state.all && state.on} disabled={!state.all} onChange={(e) => change(e.target.checked)} className="mt-1" />
        <span>
          口コミを書いた職場に質問が届いたら、メールで知らせる
          <span className="mt-0.5 block text-xs leading-5 text-gray-500">
            {state.all ? "メールには、職場の名前や、質問した人は書きません。" : "いま、メールの通知はすべてオフになっています。"}
          </span>
        </span>
      </label>
    </section>
  );
}
