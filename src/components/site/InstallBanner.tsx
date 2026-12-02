"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getLocalUser } from "@/lib/authUser";
import { isNativeApp } from "@/lib/biometric";
import { useInstall } from "@/lib/install";
import { openInstallGuide, rememberInstallGuide } from "@/lib/installGuide";

// 単体サイト（本音・論文検索・資格チェックリスト）の全ページに出す、「ホーム画面に追加可能！」。押すと、アプリのログイン画面へ。
// ログインしたあと、ホーム画面に追加する案内が出る（InstallGuideDialog）。すでにログインしている人は、その場で案内を開く。
// ログイン・登録・マイページ・投稿の画面では、邪魔になるので出さない。追加済み・iPhoneアプリの中でも出さない。
const HIDE = /^\/(?:kuchikomi|nintei|paper-search)\/(?:login|register|forgot-password|welcome|mypage)(?:\/|$)|\/write(?:\/|$)/;

export default function InstallBanner() {
  const pathname = usePathname();
  const router = useRouter();
  const { mode } = useInstall();
  const [native, setNative] = useState(false);
  useEffect(() => setNative(isNativeApp()), []);

  // 最初の表示（mode が分かる前）から出しておく。ページの高さが、あとから動かないように
  if (mode === "installed" || native || HIDE.test(pathname)) return null;

  async function onClick(e: React.MouseEvent) {
    e.preventDefault();
    const { data } = await getLocalUser();
    if (data.user) {
      openInstallGuide();
      return;
    }
    rememberInstallGuide();
    router.push("/login");
  }

  return (
    // data-nosnippet: 全ページの上にある定型文が、検索結果の説明文に使われないようにする
    <div data-nosnippet className="border-b border-[var(--lp-g100,#e0f2f4)] bg-[#e8f7fa]">
      <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-2 sm:px-5">
        <p className="text-xs font-bold leading-5 text-gray-900">
          <span aria-hidden="true">📲 </span>ホーム画面に追加可能！
          <span className="hidden font-normal text-gray-700 sm:inline">　アプリのように、1タップで開けます</span>
        </p>
        <Link href="/login" onClick={onClick} className="shrink-0 rounded-full bg-relight-gradient px-3.5 py-1.5 text-xs font-bold text-gray-900">
          アプリで追加する
        </Link>
      </div>
    </div>
  );
}
