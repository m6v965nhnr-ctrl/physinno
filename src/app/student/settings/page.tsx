"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { setMyAccountType } from "@/lib/account";
import { notify } from "@/lib/notify";
import { useMyAccount } from "@/lib/useMyAccount";
import { School, searchSchools, setMySchool } from "@/lib/exams";
import {
  estimatedExamDate,
  getMyStudentProfile,
  graduationYearOptions,
  updateMyStudentProfile,
} from "@/lib/student";
import { askConfirm } from "@/lib/confirm";
import { takeReturnTo } from "@/lib/returnTo";
import { LoadingScreen } from "@/components/states";
import { HOME_WIDGET_LABELS, HomeWidgetKey, HomeWidgetVisibility, getHomeWidgetState, setStudentWidgetHidden } from "@/lib/homeWidgets";
import DailyQuizReminder from "@/components/DailyQuizReminder";

// 学生の設定: 名前・自己紹介(他のユーザーに見える)と、養成校・卒業予定年・国試日(本人だけに表示)
export default function StudentSettingsPage() {
  const router = useRouter();
  const { loading, userId } = useMyAccount(["student"]);

  const [welcome, setWelcome] = useState(false);
  const [fullName, setFullName] = useState("");
  const [biography, setBiography] = useState("");
  const [schoolName, setSchoolName] = useState("");
  const [graduationYear, setGraduationYear] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [schoolOptions, setSchoolOptions] = useState<School[]>([]);
  const [widgets, setWidgets] = useState<HomeWidgetVisibility | null>(null);
  const [lockedByClass, setLockedByClass] = useState<Record<HomeWidgetKey, boolean>>({} as Record<HomeWidgetKey, boolean>);

  useEffect(() => {
    getHomeWidgetState().then(({ visible, lockedByClass }) => {
      setWidgets(visible);
      setLockedByClass(lockedByClass);
    });
  }, []);

  async function handleToggleWidget(key: HomeWidgetKey, show: boolean) {
    setWidgets((w) => (w ? { ...w, [key]: show } : w));
    const ok = await setStudentWidgetHidden(key, !show);
    if (!ok) {
      notify("変更できませんでした");
      setWidgets((w) => (w ? { ...w, [key]: !show } : w));
    }
  }

  // 学校名の入力に合わせて、すでに登録されている学校を候補に出す(同じ学校が別々に登録されないように)
  useEffect(() => {
    const q = schoolName.trim();
    if (q.length < 1) {
      setSchoolOptions([]);
      return;
    }
    const timer = setTimeout(() => {
      searchSchools(q).then(setSchoolOptions);
    }, 250);
    return () => clearTimeout(timer);
  }, [schoolName]);

  useEffect(() => {
    setWelcome(new URLSearchParams(window.location.search).get("welcome") === "1");
  }, []);

  useEffect(() => {
    if (!userId) return;

    (async () => {
      const [{ data: profile }, student, { data: me }] = await Promise.all([
        supabase
          .from("pt_profiles")
          .select("full_name, biography")
          .eq("user_id", userId)
          .maybeSingle(),
        getMyStudentProfile(userId),
        supabase.from("users").select("full_name").eq("id", userId).maybeSingle(),
      ]);

      setFullName(profile?.full_name || me?.full_name || "");
      setBiography(profile?.biography ?? "");
      setSchoolName(student?.school_name ?? "");
      setGraduationYear(student?.graduation_year ?? graduationYearOptions()[0]);
      setLoaded(true);
    })();
  }, [userId]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();

    if (!fullName.trim()) {
      notify("名前を入力してください");
      document.getElementById("field-name")?.focus();
      return;
    }

    if (!schoolName.trim()) {
      notify("養成校名を入力してください");
      document.getElementById("field-school")?.focus();
      return;
    }

    setSaving(true);

    // 名前・自己紹介は pt_profiles に保存(コメントやメッセージで他のユーザーに表示される)
    const { data: existing } = await supabase
      .from("pt_profiles")
      .select("id")
      .eq("user_id", userId)
      .maybeSingle();

    const profileFields = { full_name: fullName.trim(), biography: biography.trim() || null };

    const profileResult = existing
      ? await supabase.from("pt_profiles").update(profileFields).eq("id", existing.id)
      : await supabase.from("pt_profiles").insert({ user_id: userId, ...profileFields });

    if (profileResult.error) {
      setSaving(false);
      notify(`保存できませんでした: ${profileResult.error.message}`);
      return;
    }

    const schoolError = await setMySchool(schoolName);

    if (schoolError) {
      setSaving(false);
      notify(`学校名を保存できませんでした: ${schoolError}`);
      return;
    }

    const error = await updateMyStudentProfile(userId, {
      graduation_year: graduationYear,
      // 国試の日は、卒業予定年から自動で計算する。以前の入力は、消す
      national_exam_date: null,
    });

    setSaving(false);

    if (error) {
      notify(`保存できませんでした: ${error}`);
      return;
    }

    notify("保存しました");
    if (welcome) {
      // 登録直後は、設定が終わったら、そのまま最初の10問へ（登録後に何も起きない、を防ぐ）
      notify("まず10問、解いてみましょう");
      router.push(takeReturnTo() ?? "/student/quiz/play?mode=unanswered&n=10&order=random");
      return;
    }
    router.push("/student");
  }

  async function handleBecomePt() {
    if (
      !await askConfirm(
        "PTのアカウントに切り替えますか？\n学生向けの機能（実習・就活トラッカー、国試カウントダウンなど）は使えなくなります。\n（記録したデータは残ります）"
      )
    ) {
      return;
    }

    const error = await setMyAccountType("pt");

    if (error) {
      notify(error);
      return;
    }

    window.location.href = "/mypage/edit?welcome=1";
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push("/");
  }

  if (loading || !loaded) {
    return (
      <LoadingScreen />
    );
  }

  const years = graduationYearOptions();
  if (graduationYear && !years.includes(graduationYear)) years.unshift(graduationYear);
  const estimatedDate = estimatedExamDate(graduationYear);

  return (
    <main className="min-h-screen bg-white px-6 py-10 pb-28">
      <div className="mx-auto max-w-lg">
        <Link href="/student" className="text-sm text-gray-400">
          ← 学生ホーム
        </Link>

        <h1 className="mt-4 text-2xl font-semibold tracking-tight">学生の設定</h1>

        {welcome && (
          <div className="mt-4 rounded-2xl bg-emerald-50 p-4 text-sm leading-6 text-emerald-800">
            登録ありがとうございます！名前と養成校名を入力してください（どちらも必須です）。名前は、コメントやメッセージで他のユーザーに表示されます。
            養成校名や卒業予定は、あなただけに表示されます（学校ごとの勉強方法の共有に使います）。
          </div>
        )}

        <form onSubmit={handleSave} className="mt-6 space-y-6">
          <section className="space-y-4">
            <h2 className="text-sm font-semibold text-gray-900">他のユーザーに表示される情報</h2>

            <label className="block text-sm font-medium" htmlFor="field-name">
              名前（ニックネーム可）
              <input
                id="field-name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                maxLength={40}
                placeholder="例: 山田 花子"
                className="mt-1 w-full rounded-2xl border border-gray-200 px-4 py-3 text-sm font-normal outline-none focus:border-gray-400"
              />
            </label>

            <label className="block text-sm font-medium">
              自己紹介（任意）
              <textarea
                value={biography}
                onChange={(e) => setBiography(e.target.value)}
                maxLength={500}
                rows={3}
                placeholder="興味のある分野や、先輩に聞いてみたいことなど"
                className="mt-1 w-full rounded-2xl border border-gray-200 px-4 py-3 text-sm font-normal outline-none focus:border-gray-400"
              />
            </label>
          </section>

          <section className="space-y-4 rounded-2xl border border-gray-100 p-4">
            <h2 className="text-sm font-semibold text-gray-900">
              あなただけに表示される情報
              <span className="ml-2 rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-normal text-gray-500">
                非公開
              </span>
            </h2>

            <label className="block text-sm font-medium" htmlFor="field-school">
              養成校名（必須）
              <input
                id="field-school"
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                maxLength={100}
                list="school-options"
                placeholder="例: 〇〇リハビリテーション専門学校"
                className="mt-1 w-full rounded-2xl border border-gray-200 px-4 py-3 text-sm font-normal outline-none focus:border-gray-400"
              />
              <datalist id="school-options">
                {schoolOptions.map((s) => (
                  <option key={s.id} value={s.name} />
                ))}
              </datalist>
              <span className="mt-1 block text-xs font-normal leading-5 text-gray-400">
                正式名称で入力してください。同じ学校を登録した人だけが、その学校の先輩からの勉強方法を見て、書き込めます（学校は自己申告です）。
                候補に出た学校は、選ぶと同じ学校としてまとまります。
              </span>
            </label>

            <label className="block text-sm font-medium">
              卒業予定（3月卒業の年）
              <select
                value={graduationYear}
                onChange={(e) => setGraduationYear(Number(e.target.value))}
                className="mt-1 w-full rounded-2xl border border-gray-200 px-4 py-3 text-sm font-normal outline-none focus:border-gray-400"
              >
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}年3月卒業予定
                  </option>
                ))}
              </select>
              <span className="mt-1 block text-xs font-normal leading-5 text-gray-400">
                {graduationYear}年4月1日に、自動でPTのアカウントに切り替わります。
                国試に合格できなかった場合などは、4月1日までに卒業予定年を変更してください。
              </span>
            </label>

            <div className="rounded-2xl bg-gray-50 p-4">
              <p className="text-sm font-medium text-gray-900">国家試験の日</p>
              <p className="mt-1 text-sm text-gray-900">
                {estimatedDate.getFullYear()}年{estimatedDate.getMonth() + 1}月{estimatedDate.getDate()}日ごろ
                <span className="ml-2 rounded-full bg-white px-2 py-0.5 text-[11px] text-gray-600">卒業予定から自動で計算</span>
              </p>
              <p className="mt-1 text-xs leading-5 text-gray-600">
                入力はいりません。カウントダウンは、この日で数えます。実際の日程は、厚生労働省の発表で確認してください。
              </p>
            </div>
          </section>

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-full bg-black py-3.5 text-sm font-medium text-white disabled:opacity-50"
          >
            {saving ? "保存中…" : "保存する"}
          </button>
        </form>

        <DailyQuizReminder className="mt-6" />

        <section className="mt-6 space-y-3 rounded-2xl border border-gray-100 p-4">
          <h2 className="text-sm font-semibold text-gray-900">ホーム画面に表示するもの</h2>
          <p className="text-xs leading-5 text-gray-500">
            ホームの「非表示にする」で消したものは、ここでいつでも戻せます。クラスの先生が外しているものは、ここでは選べません。
          </p>
          {widgets === null ? (
            <p className="text-xs text-gray-400">読み込み中…</p>
          ) : (
            <ul className="space-y-2">
              {(Object.keys(HOME_WIDGET_LABELS) as HomeWidgetKey[]).map((key) => (
                <li key={key}>
                  <label className={`flex items-center gap-2 text-sm ${lockedByClass[key] ? "text-gray-400" : ""}`}>
                    <input
                      type="checkbox"
                      checked={widgets[key]}
                      disabled={lockedByClass[key]}
                      onChange={(e) => handleToggleWidget(key, e.target.checked)}
                    />
                    {HOME_WIDGET_LABELS[key]}
                    {lockedByClass[key] && <span className="text-xs text-gray-400">（先生がクラスで非表示にしています）</span>}
                  </label>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="mt-10 space-y-3 border-t pt-6 text-sm">
          <Link href="/notifications" className="block text-gray-600 underline underline-offset-4">
            通知の設定（メール通知のオン・オフ）
          </Link>
          <button onClick={handleBecomePt} className="block text-left text-gray-600 underline underline-offset-4">
            すでに卒業・免許取得済みなので、PTのアカウントに切り替える
          </button>
          <button onClick={handleLogout} className="block text-left text-gray-400 underline underline-offset-4">
            ログアウト
          </button>
          <Link href="/mypage/blocked" className="block text-gray-400 underline underline-offset-4">
            ブロック中のユーザー
          </Link>
          <Link href="/mypage/ai-consent" className="block text-gray-400 underline underline-offset-4">
            AIへの送信の同意
          </Link>
          <Link href="/mypage/delete-account" className="block text-gray-400 underline underline-offset-4">
            退会する（アカウントの削除）
          </Link>
        </section>
      </div>
    </main>
  );
}
