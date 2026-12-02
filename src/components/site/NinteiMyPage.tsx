"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getLocalUser } from "@/lib/authUser";
import { askConfirm } from "@/lib/confirm";
import { notify } from "@/lib/notify";
import { ACHIEVEMENT_CATEGORY_LABEL, deleteAchievement, listMyAchievements, listQualificationTargets, type Achievement, type QualificationTarget } from "@/lib/achievements";
import QualificationTargets from "@/components/QualificationTargets";
import AchievementQuickForm from "@/components/site/AchievementQuickForm";
import SiteAccountCard from "@/components/site/SiteAccountCard";

// 「リハ職の資格チェックリスト」の自分の進捗。目標・記録は、Re:light の「実績・資格更新」と同じデータ
export default function NinteiMyPage() {
  const router = useRouter();
  const [user, setUser] = useState<{ id: string; email: string } | null>(null);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [targets, setTargets] = useState<QualificationTarget[] | null>(null);

  const reload = useCallback(async (uid: string) => {
    const [a, t] = await Promise.all([listMyAchievements(uid), listQualificationTargets(uid)]);
    setAchievements(a);
    setTargets(t);
  }, []);

  useEffect(() => {
    getLocalUser().then(({ data }) => {
      if (!data.user) {
        router.replace("/nintei/login?next=%2Fnintei%2Fmypage");
        return;
      }
      setUser({ id: data.user.id, email: data.user.email ?? "" });
      reload(data.user.id);
    });
  }, [router, reload]);

  if (!user || !targets) return <p className="px-5 py-10 text-center text-sm text-gray-500" role="status">読み込み中…</p>;

  async function remove(id: string) {
    if (!(await askConfirm("この記録を削除します。元に戻せません。よろしいですか？", { okLabel: "削除する", danger: true }))) return;
    if (await deleteAchievement(id)) notify("削除できませんでした");
    reload(user!.id);
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5 px-5 py-6">
      <h1 className="text-2xl font-bold text-gray-900">自分の進捗</h1>

      <section className="rounded-3xl border border-gray-100 bg-white p-4">
        <QualificationTargets userId={user.id} targets={targets} achievements={achievements} onChanged={() => reload(user.id)} recordHref={() => "#record"} />
        <p className="mt-3 text-[11px] leading-4 text-gray-500">目標の名前は、Re:light のプロフィールで、ほかの利用者に表示されることがあります。</p>
      </section>

      <section id="record" className="scroll-mt-16 rounded-3xl border border-gray-100 bg-white p-4">
        <h2 className="mb-3 text-base font-bold text-gray-900">研修・発表を記録する</h2>
        <AchievementQuickForm onSaved={() => reload(user.id)} />
      </section>

      <section className="rounded-3xl border border-gray-100 bg-white p-4">
        <h2 className="text-base font-bold text-gray-900">これまでの記録（{achievements.length}件）</h2>
        {achievements.length === 0 ? (
          <p className="mt-2 text-sm text-gray-500">まだ記録がありません。</p>
        ) : (
          <ul className="mt-2 divide-y divide-gray-100">
            {achievements.map((a) => (
              <li key={a.id} className="flex items-start justify-between gap-3 py-2">
                <span className="min-w-0 text-sm text-gray-900">
                  {a.title || ACHIEVEMENT_CATEGORY_LABEL[a.category]}
                  <span className="block text-xs text-gray-500">{ACHIEVEMENT_CATEGORY_LABEL[a.category]} ・ {a.achieved_on}{a.points > 0 ? ` ・ ${a.points}ポイント` : ""}</span>
                </span>
                <button type="button" aria-label={`${a.title || "記録"}を削除`} onClick={() => remove(a.id)} className="shrink-0 px-2 text-gray-400 hover:text-gray-700">×</button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <SiteAccountCard siteKey="nintei" email={user.email} />
    </div>
  );
}
