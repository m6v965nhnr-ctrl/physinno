"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { isStandaloneApp } from "@/lib/install";
import { getMyAccountType, landingPathFor } from "@/lib/account";

// ホーム画面のアプリとして開いたときは、サイトの紹介（トップ）ではなく、最初の画面（PT・一般は検索、学生はマイページ）か、
// 未ログインならログイン画面へ送る。iPhoneは、追加したときに開いていたページから起動することがあるため、
// トップから始まる場合にも備える。always を付けると、ブラウザで開いたときも送る（/start 用）
export default function StandaloneRedirect({ always = false }: { always?: boolean }) {
  const router = useRouter();

  useEffect(() => {
    if (!always && !isStandaloneApp()) return;

    // 行き先が決まる前から、よく使う行き先の画面を読み込んでおく(認証確認と並行して進む)
    router.prefetch("/login");
    router.prefetch("/pts");
    router.prefetch("/mypage");

    // 起動の入口（/start）では、ロゴが出きるまで少しだけ待つ（確認が早いと、一瞬で消えて見えないため）
    const shown = new Promise((resolve) => setTimeout(resolve, always ? 700 : 0));

    // 起動の途中で別の画面に移ったとき（アプリで通知を押したときなど）は、あとから上書きしない
    let left = false;
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session) {
        await shown;
        if (!left) router.replace("/login");
        return;
      }
      const landingPath = landingPathFor(await getMyAccountType(session.user.id));
      router.prefetch(landingPath);
      await shown;
      if (!left) router.replace(landingPath);
    });
    return () => {
      left = true;
    };
  }, [router, always]);

  return null;
}
