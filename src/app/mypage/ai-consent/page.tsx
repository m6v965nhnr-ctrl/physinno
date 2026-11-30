"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { notify } from "@/lib/notify";
import { AI_CONSENT_TEXT, grantAiConsent, hasAiConsent, revokeAiConsent } from "@/lib/aiConsent";

// AIへの送信の同意の、今の状態と取り消し
export default function AiConsentPage() {
  const [agreed, setAgreed] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    hasAiConsent().then(setAgreed);
  }, []);

  async function change(next: boolean) {
    setBusy(true);
    const error = next ? await grantAiConsent() : await revokeAiConsent();
    setBusy(false);
    if (error) return notify(error);
    setAgreed(next);
    notify(next ? "同意しました" : "同意を取り消しました");
  }

  return (
    <main className="min-h-screen bg-white px-6 py-10 pb-28">
      <div className="mx-auto max-w-lg">
        <Link href="/mypage" className="text-sm text-gray-500">
          ← マイページ
        </Link>

        <h1 className="mt-4 text-2xl font-semibold tracking-tight">AIへの送信の同意</h1>
        <p className="mt-4 whitespace-pre-line rounded-2xl bg-gray-50 p-4 text-sm leading-7 text-gray-700">{AI_CONSENT_TEXT}</p>
        <p className="mt-3 text-sm leading-6 text-gray-600">
          同意しなくても、AI以外の機能は使えます。詳しくは
          <Link href="/privacy" className="underline">
            プライバシーポリシー
          </Link>
          をご覧ください。
        </p>

        {agreed === null ? (
          <p className="mt-8 text-sm text-gray-400">読み込み中…</p>
        ) : (
          <div className="mt-8 flex items-center justify-between gap-3 rounded-2xl border border-gray-100 px-4 py-3">
            <span className="text-sm text-gray-900">今の状態: {agreed ? "同意しています" : "同意していません"}</span>
            <button
              type="button"
              onClick={() => change(!agreed)}
              disabled={busy}
              className="shrink-0 rounded-full border border-gray-300 px-4 py-1.5 text-xs text-gray-700 disabled:opacity-50"
            >
              {agreed ? "同意を取り消す" : "同意する"}
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
