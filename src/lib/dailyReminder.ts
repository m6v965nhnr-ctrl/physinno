"use client";

import { Capacitor } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";
import { isNativeApp } from "@/lib/biometric";
import { parseReminderTime } from "@/lib/reminderTime";

// 「今日の10問」を毎日知らせる、端末の中の通知（サーバーからは送らない）。本人がオンにしたときだけ。
const KEY = "relight-daily-quiz";
const ID = 1001;
export const REMINDER_PATH = "/student/quiz/play?mode=unanswered&n=10&order=random";

// 通知の部品が入っていない古いアプリでは、false（設定の欄を出さない）
export function reminderAvailable(): boolean {
  return isNativeApp() && Capacitor.isPluginAvailable("LocalNotifications");
}

export function getReminderTime(): string | null {
  try {
    const v = localStorage.getItem(KEY);
    return v && parseReminderTime(v) ? v : null;
  } catch {
    return null;
  }
}

// null で取り消し。保存は、予約が成功してから
export async function setReminderTime(time: string | null): Promise<"ok" | "denied" | "failed"> {
  if (!reminderAvailable()) return "failed";
  try {
    if (time === null) {
      await LocalNotifications.cancel({ notifications: [{ id: ID }] });
      localStorage.removeItem(KEY);
      return "ok";
    }
    const at = parseReminderTime(time);
    if (!at) return "failed";
    if ((await LocalNotifications.requestPermissions()).display !== "granted") return "denied";
    await LocalNotifications.cancel({ notifications: [{ id: ID }] });
    // on（時と分）の指定は、毎日くり返す
    await LocalNotifications.schedule({
      notifications: [
        { id: ID, title: "今日の10問", body: "約3分。解くと、すぐに解説が読めます", schedule: { on: at }, extra: { path: REMINDER_PATH } },
      ],
    });
    localStorage.setItem(KEY, time);
    return "ok";
  } catch {
    return "failed";
  }
}
