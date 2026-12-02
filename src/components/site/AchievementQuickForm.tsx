"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { notify } from "@/lib/notify";
import { ACHIEVEMENT_CATEGORIES, ACHIEVEMENT_CATEGORY_LABEL, ACHIEVEMENT_FIELD_CONFIG, type AchievementCategory } from "@/lib/achievements";
import { INPUT_CLASS, PRIMARY_BUTTON_CLASS } from "@/lib/ui";

const today = () => new Date().toLocaleDateString("sv-SE"); // YYYY-MM-DD（手元の日付）

// 資格チェックリストの中で、研修・発表などを短く記録する。自分だけに見える記録として保存する（Re:light の実績と同じ場所）
export default function AchievementQuickForm({ onSaved }: { onSaved: () => void }) {
  const [category, setCategory] = useState<AchievementCategory>("training");
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(today);
  const [points, setPoints] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    if (!title.trim()) return notify("名前を入れてください");
    const p = points.trim();
    if (p && !(Number(p) >= 0 && Number(p) <= 1000)) return notify("ポイントは、0〜1000の数字で入れてください");
    setSaving(true);
    // 作業療法士・言語聴覚士は投稿の権限がないので、記録専用の入口（自分だけに見える記録を足す）を使う
    const { error } = await supabase.rpc("add_my_achievement", { p_category: category, p_title: title.trim().slice(0, 200), p_date: date || today(), p_points: p ? Number(p) : null });
    setSaving(false);
    if (error) return notify("記録できませんでした。もう一度お試しください");
    notify("記録しました");
    setTitle("");
    setPoints("");
    onSaved();
  }

  return (
    <form onSubmit={submit} className="space-y-2">
      <select aria-label="種類" value={category} onChange={(e) => setCategory(e.target.value as AchievementCategory)} className={INPUT_CLASS}>
        {ACHIEVEMENT_CATEGORIES.map((c) => (
          <option key={c} value={c}>{ACHIEVEMENT_CATEGORY_LABEL[c]}</option>
        ))}
      </select>
      <input aria-label="名前" maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={ACHIEVEMENT_FIELD_CONFIG[category].titlePlaceholder} className={INPUT_CLASS} />
      <div className="grid grid-cols-2 gap-2">
        <input aria-label="日付" type="date" value={date} onChange={(e) => setDate(e.target.value)} className={`${INPUT_CLASS} min-w-0`} />
        <input aria-label="ポイント（任意）" inputMode="decimal" value={points} onChange={(e) => setPoints(e.target.value)} placeholder="ポイント（任意）" className={`${INPUT_CLASS} min-w-0`} />
      </div>
      <p className="text-[11px] leading-4 text-gray-500">自分だけに見える記録です。患者さんが特定される情報は書かないでください。</p>
      <button type="submit" disabled={saving} className={PRIMARY_BUTTON_CLASS}>{saving ? "記録中…" : "記録する"}</button>
    </form>
  );
}
