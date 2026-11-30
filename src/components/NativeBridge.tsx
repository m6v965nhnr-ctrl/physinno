"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { LocalNotifications } from "@capacitor/local-notifications";
import { reminderAvailable } from "@/lib/dailyReminder";

// iPhoneアプリの中だけの受け口。通知を押したら、一問一答を開く（ほかの行き先は開かない）
export default function NativeBridge() {
  const router = useRouter();

  useEffect(() => {
    if (!reminderAvailable()) return;
    const handle = LocalNotifications.addListener("localNotificationActionPerformed", (action) => {
      const path = (action.notification.extra as { path?: unknown } | undefined)?.path;
      if (typeof path === "string" && path.startsWith("/student/quiz/")) router.push(path);
    });
    return () => {
      handle.then((h) => h.remove()).catch(() => {});
    };
  }, [router]);

  return null;
}
