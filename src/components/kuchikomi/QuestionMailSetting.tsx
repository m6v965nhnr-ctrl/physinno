"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { notify } from "@/lib/notify";

type Kind = "workplace_question" | "review_thanks" | "review_milestone";

const ROWS: { kind: Kind; label: string; hint: string }[] = [
  { kind: "workplace_question", label: "口コミを書いた職場に質問が届いたら、メールで知らせる", hint: "メールには、職場の名前や、質問した人は書きません。" },
  { kind: "review_thanks", label: "口コミを書いたあとに、お礼のメールを受け取る", hint: "口コミを新しく書いたときに、1通だけ届きます（公開日をお知らせします）。" },
  { kind: "review_milestone", label: "口コミが「参考になった」の節目に達したら、メールで知らせる", hint: "5・10・30・50・100人に達したときだけ届きます。" },
];

// 「リハ職の本音」のメール設定（質問が届いたとき・口コミを書いたあとのお礼）
export default function QuestionMailSetting() {
  const [state, setState] = useState<{ all: boolean; kinds: Record<string, boolean> } | null>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.rpc("get_my_email_notification_settings");
      const row = (Array.isArray(data) ? data[0] : data) as { enabled: boolean; kinds: Record<string, boolean> } | undefined;
      if (row) setState({ all: row.enabled ?? true, kinds: row.kinds ?? {} });
    })();
  }, []);

  if (!state) return null;

  async function change(kind: Kind, on: boolean) {
    setState((s) => s && { ...s, kinds: { ...s.kinds, [kind]: on } });
    const { error } = await supabase.rpc("set_my_email_notification_kind", { p_kind: kind, p_enabled: on });
    if (error) {
      setState((s) => s && { ...s, kinds: { ...s.kinds, [kind]: !on } });
      notify("設定を保存できませんでした。もう一度お試しください");
    }
  }

  return (
    <section className="space-y-3 rounded-2xl bg-white p-4">
      {ROWS.map((r) => (
        <label key={r.kind} className="flex items-start gap-2 text-sm text-gray-900">
          <input type="checkbox" checked={state.all && (state.kinds[r.kind] ?? true)} disabled={!state.all} onChange={(e) => change(r.kind, e.target.checked)} className="mt-1" />
          <span>
            {r.label}
            <span className="mt-0.5 block text-xs leading-5 text-gray-500">
              {state.all ? r.hint : "いま、メールの通知はすべてオフになっています。"}
            </span>
          </span>
        </label>
      ))}
    </section>
  );
}
