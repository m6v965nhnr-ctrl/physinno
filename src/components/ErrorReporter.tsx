"use client";

import { useEffect } from "react";
import { reportClientError } from "@/lib/errorReport";

// 画面で起きた、捕まえられていないエラーを、運営の画面（/admin）に集める
export default function ErrorReporter() {
  useEffect(() => {
    function onError(event: ErrorEvent) {
      const err = event.error as { message?: string; stack?: string } | null | undefined;
      // 構文エラーは、呼び出し履歴に場所が出ないので、起きたファイルと行を足して送る
      const at = event.filename ? `at ${event.filename}:${event.lineno}:${event.colno}` : "";
      reportClientError(
        err && at && !err.stack?.includes("://")
          ? { message: err.message, stack: `${err.stack ?? ""}\n${at}` }
          : (event.error ?? event.message)
      );
    }
    function onRejection(event: PromiseRejectionEvent) {
      reportClientError(event.reason, "unhandledrejection");
    }

    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);

  return null;
}
