"use client";

import { useEffect, useState } from "react";
import { notify } from "@/lib/notify";
import { getReminderTime, reminderAvailable, setReminderTime } from "@/lib/dailyReminder";

const DEFAULT_TIME = "19:00";

// 「今日の10問」の通知の設定。iPhoneアプリの中だけに出る
export default function DailyQuizReminder({ className = "" }: { className?: string }) {
  const [available, setAvailable] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);
  const [time, setTime] = useState(DEFAULT_TIME);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setAvailable(reminderAvailable());
    const current = getReminderTime();
    setSaved(current);
    if (current) setTime(current);
  }, []);

  if (!available) return null;

  async function apply(next: string | null) {
    setBusy(true);
    const result = await setReminderTime(next);
    setBusy(false);
    if (result === "denied") return notify("iPhoneの「設定」で通知を許可すると使えます", "info");
    if (result === "failed") return notify("通知を設定できませんでした");
    setSaved(next);
    notify(next ? `毎日 ${next} にお知らせします` : "お知らせを止めました");
  }

  return (
    <section className={`space-y-3 rounded-2xl border border-gray-100 bg-white p-4 ${className}`}>
      <label className="flex items-center justify-between gap-3">
        <span className="text-sm font-semibold text-gray-900">「今日の10問」を毎日お知らせする</span>
        <input type="checkbox" checked={saved !== null} disabled={busy} onChange={(e) => apply(e.target.checked ? time : null)} className="h-5 w-5 shrink-0" />
      </label>
      <label className="flex items-center justify-between gap-3 text-sm text-gray-700">
        時刻
        <input
          type="time"
          value={time}
          disabled={busy}
          onChange={(e) => {
            setTime(e.target.value);
          }}
          onBlur={() => {
            if (saved !== null && time && time !== saved) apply(time);
          }}
          className="rounded-xl border border-gray-300 px-3 py-1.5"
        />
      </label>
      <p className="text-xs leading-5 text-gray-500">このiPhoneの中だけの通知です。オフでも、アプリはすべて使えます。</p>
    </section>
  );
}
