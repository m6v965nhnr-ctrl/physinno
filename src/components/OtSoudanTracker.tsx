"use client";

import { useEffect, useRef } from "react";
import { track } from "@vercel/analytics";
import { OT_VIEW_EVENT, logOt, rememberOtFrom } from "@/lib/otSoudan";

// 相談室のページが開かれたことを、「どこから来たか」つきで数える（画面には何も出さない）
export default function OtSoudanTracker() {
  const sent = useRef(false);
  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    track(OT_VIEW_EVENT, { from: rememberOtFrom() });
    logOt("view");
  }, []);
  return null;
}
