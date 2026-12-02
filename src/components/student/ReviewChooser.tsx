"use client";

import { useEffect, useId, useState } from "react";
import Link from "next/link";
import { ReviewUnit, listReviewUnits } from "@/lib/quiz";

// 「復習」を押したときの選択。ごちゃ混ぜで解く／科目ごとに解く（間違いのある科目だけ）
export default function ReviewChooser({ open, onClose, total }: { open: boolean; onClose: () => void; total: number }) {
  const titleId = useId();
  const [units, setUnits] = useState<ReviewUnit[] | null>(null);

  useEffect(() => {
    if (!open) return;
    let alive = true;
    setUnits(null);
    listReviewUnits().then((u) => alive && setUnits(u));
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      alive = false;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[10000] flex items-end justify-center bg-black/40 sm:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[85dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-5 sm:rounded-3xl"
      >
        <div className="flex items-start justify-between">
          <h2 id={titleId} className="text-base font-semibold text-gray-900">🔁 復習</h2>
          <button type="button" onClick={onClose} aria-label="閉じる" className="text-xl leading-none text-gray-400 hover:text-gray-600">×</button>
        </div>
        <p className="mt-1 text-xs leading-5 text-gray-500">一度でも間違えた問題です。復習の中で正解すると、ここから消えます。</p>

        <Link
          href="/student/quiz/play?mode=wrong&n=0&order=random"
          className="mt-4 block rounded-full bg-black py-3 text-center text-sm font-bold text-white"
        >
          ごちゃ混ぜで解く（{total}問）
        </Link>

        <h3 className="mt-5 text-sm font-semibold text-gray-900">科目ごとに解く</h3>
        {units === null ? (
          <p className="mt-2 text-xs text-gray-400">読み込み中…</p>
        ) : units.length === 0 ? (
          <p className="mt-2 text-xs text-gray-500">復習する問題はありません。</p>
        ) : (
          <ul className="mt-2 divide-y divide-gray-100 rounded-2xl border border-gray-100">
            {units.map((u) => (
              <li key={u.id}>
                <Link
                  href={`/student/quiz/play?mode=wrong&unit=${encodeURIComponent(u.id)}&n=0&order=seq`}
                  className="flex items-center justify-between gap-3 px-4 py-3 text-sm text-gray-900 active:bg-gray-50"
                >
                  <span className="min-w-0 flex-1 font-medium leading-5">{u.name}</span>
                  <span className="shrink-0 text-xs font-semibold text-red-500">{u.wrong}問</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
