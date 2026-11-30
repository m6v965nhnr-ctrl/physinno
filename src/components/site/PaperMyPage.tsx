"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getLocalUser } from "@/lib/authUser";
import SiteAccountCard from "@/components/site/SiteAccountCard";

// 「リハ職の論文検索」のマイページ。保存した論文は、検索画面の中で見る
export default function PaperMyPage() {
  const router = useRouter();
  const [email, setEmail] = useState<string | null>(null);

  useEffect(() => {
    getLocalUser().then(({ data }) => {
      if (!data.user) router.replace("/paper-search/login?next=%2Fpaper-search%2Fmypage");
      else setEmail(data.user.email ?? "");
    });
  }, [router]);

  if (email === null) return <p className="px-5 py-10 text-center text-sm text-gray-500" role="status">読み込み中…</p>;

  return (
    <div className="mx-auto max-w-md space-y-5 px-5 py-8">
      <h1 className="text-2xl font-bold text-gray-900">マイページ</h1>
      <section className="rounded-2xl border border-gray-100 bg-white p-4">
        <p className="text-sm leading-6 text-gray-700">ログイン中は、回数の制限なしで検索できます。保存した論文は、検索欄の下の「保存した論文を見る」から開けます。</p>
        <Link href="/paper-search#search" className="mt-3 inline-block rounded-full bg-relight-gradient px-5 py-2.5 text-sm font-bold">論文を探す</Link>
      </section>
      <SiteAccountCard siteKey="paper" email={email} />
    </div>
  );
}
