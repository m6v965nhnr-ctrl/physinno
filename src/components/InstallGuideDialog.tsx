"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import AddToHomeButton from "@/components/AddToHomeButton";
import { getLocalUser } from "@/lib/authUser";
import { isNativeApp } from "@/lib/biometric";
import { useInstall } from "@/lib/install";
import { INSTALL_GUIDE_EVENT, NO_GUIDE_PATH, clearInstallGuide, hasInstallGuide } from "@/lib/installGuide";

// 「ホーム画面に追加」の案内を、画面の上に出す。
//  - 単体サイトのバナー（InstallBanner）から、アプリのログインを通ったあと、最初の画面で1回
//  - すでにログインしている人が、バナーを押したとき（INSTALL_GUIDE_EVENT）
// アプリの中の画面が人によって違う（検索・マイページ・設定）ので、特定の画面ではなく、アプリ全体に1つだけ置く。
export default function InstallGuideDialog() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const show = () => {
      if (!isNativeApp()) setOpen(true);
    };
    window.addEventListener(INSTALL_GUIDE_EVENT, show);
    return () => window.removeEventListener(INSTALL_GUIDE_EVENT, show);
  }, []);

  // ログインしたあとの最初の画面（認証・初期設定の画面ではない、ログイン済みの画面）で出す
  useEffect(() => {
    if (open || NO_GUIDE_PATH.test(pathname) || !hasInstallGuide()) return;
    let alive = true;
    getLocalUser().then(({ data }) => {
      if (!alive || !data.user) return;
      clearInstallGuide();
      if (!isNativeApp()) setOpen(true);
    });
    return () => {
      alive = false;
    };
  }, [pathname, open]);

  if (!open) return null;
  return <Dialog onClose={() => setOpen(false)} />;
}

function Dialog({ onClose }: { onClose: () => void }) {
  const { mode } = useInstall();
  const closeRef = useRef<HTMLButtonElement>(null);

  // すでに追加済み（ホーム画面のアプリで開いている）なら、出さずに閉じる
  useEffect(() => {
    if (mode === "installed") onClose();
  }, [mode, onClose]);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/40 p-4 sm:items-center" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label="ホーム画面に追加する" onClick={(e) => e.stopPropagation()} className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-4 shadow-xl">
        <AddToHomeButton defaultOpen />
        <button ref={closeRef} type="button" onClick={onClose} className="mt-3 w-full rounded-full border border-gray-300 py-2.5 text-sm font-semibold text-gray-700">
          閉じる
        </button>
      </div>
    </div>
  );
}
