"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getLocalUser } from "@/lib/authUser";
import { canPostWorkplaceReview, clearProfessionCache, getMyAccountType, getMyProfession, type AccountType, type Profession } from "@/lib/account";
import {
  EMPTY_REVIEW_EXTRA,
  deleteHospitalReview,
  getMyHideProfession,
  listHospitalReviews,
  listReviewTopics,
  upsertHospitalReview,
  type ReviewAxis,
  type ReviewExtra,
} from "@/lib/hospitals";
import ReviewFields, { validateReview } from "@/components/ReviewFields";
import { askConfirm } from "@/lib/confirm";
import { KUCHIKOMI_REGISTER } from "@/lib/kuchikomi";
import type { FacilityGroup } from "@/lib/reviewItems";
import { notify } from "@/lib/notify";
import { shareContent, shareUrl } from "@/lib/share";
import { supabase } from "@/lib/supabase";

// 口コミの投稿画面（職場口コミサイトの中で完結する。×を押すと、口コミサイトの施設ページへ戻る）。
// 入力欄は、アプリの職場ページの投稿画面と同じ（保存は upsertHospitalReview を共用）
export default function ReviewForm({ hospitalId, hospitalName, group }: { hospitalId: string; hospitalName: string; group: FacilityGroup | null }) {
  const router = useRouter();
  const back = `/kuchikomi/${hospitalId}`;
  const here = `${back}/write`;

  const [state, setState] = useState<"loading" | "guest" | "ready">("loading");
  const [userId, setUserId] = useState<string | null>(null);
  const [accountType, setAccountType] = useState<AccountType | null>(null);
  const [profession, setProfession] = useState<Profession | null>(null);
  const [isEdit, setIsEdit] = useState(false);

  const [scores, setScores] = useState<Record<ReviewAxis, number>>({ work_environment: 0, education_system: 0, salary: 0, overtime: 0, paid_leave: 0, openness: 0 }); // 0 = まだ選んでいない（バーは必須）
  const [overallScore, setOverallScore] = useState(0);
  const [extra, setExtra] = useState<ReviewExtra>(EMPTY_REVIEW_EXTRA);
  const [extraText, setExtraText] = useState({ annual_income: "", monthly_overtime_hours: "", annual_holidays: "", monthly_income: "", bonus_amount: "" });
  const [comment, setComment] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(true);
  const [topicInputs, setTopicInputs] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      const { data } = await getLocalUser();
      const uid = data.user?.id ?? null;
      if (!uid) {
        if (alive) setState("guest");
        return;
      }
      const [type, prof, reviews, topics] = await Promise.all([getMyAccountType(uid), getMyProfession(uid), listHospitalReviews(hospitalId), listReviewTopics(hospitalId)]);
      if (!alive) return;
      setUserId(uid);
      setAccountType(type);
      setProfession(prof);
      // 自分の口コミがあれば、編集として開く
      const mine = reviews.find((r) => r.is_mine);
      if (mine) {
        setIsEdit(true);
        setScores({ work_environment: mine.work_environment, education_system: mine.education_system, salary: mine.salary, overtime: mine.overtime, paid_leave: mine.paid_leave, openness: mine.openness });
        setOverallScore(mine.overall_score);
        setComment(mine.comment ?? "");
        setIsAnonymous(mine.is_anonymous);
        const hideProfession = await getMyHideProfession(hospitalId, uid);
        if (!alive) return;
        setExtra({ hide_profession: hideProfession, women_friendly: mine.women_friendly, employment_type: mine.employment_type, annual_income: mine.annual_income, monthly_overtime_hours: mine.monthly_overtime_hours, annual_holidays: mine.annual_holidays, age_band: mine.age_band, recommend: mine.recommend, daily_units_band: mine.daily_units_band, record_timing: mine.record_timing, type_scores: mine.type_scores, monthly_income: mine.monthly_income, bonus_amount: mine.bonus_amount, tenure_start_year: mine.tenure_start_year, tenure_end_year: mine.tenure_end_year, recommend_tags: mine.recommend_tags ?? [] });
        setExtraText({ annual_income: mine.annual_income?.toString() ?? "", monthly_overtime_hours: mine.monthly_overtime_hours?.toString() ?? "", annual_holidays: mine.annual_holidays?.toString() ?? "", monthly_income: mine.monthly_income?.toString() ?? "", bonus_amount: mine.bonus_amount?.toString() ?? "" });
      }
      setTopicInputs(Object.fromEntries(topics.filter((t) => t.is_mine).map((t) => [t.category, t.body])));
      setState("ready");
    })();
    return () => {
      alive = false;
    };
  }, [hospitalId]);

  // Escキーで閉じる
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") router.push(back);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router, back]);

  async function chooseProfession(p: "ot" | "st") {
    const { error } = await supabase.rpc("set_my_profession", { p_profession: p });
    if (error) {
      notify("職種を保存できませんでした。もう一度お試しください");
      return;
    }
    clearProfessionCache();
    setProfession(p);
  }

  async function submit() {
    if (!userId) return;
    const checked = validateReview(extra, extraText, topicInputs, { scores, overallScore, comment });
    if (checked.error !== null) {
      notify(checked.error);
      return;
    }
    setSubmitting(true);
    const error = await upsertHospitalReview({ hospitalId, userId, scores, overallScore, comment, isAnonymous, extra: checked.extra, topics: topicInputs });
    setSubmitting(false);
    if (error) {
      notify(error);
      return;
    }
    notify("口コミを投稿しました。同じ職場の方にも、教えませんか", "info", {
      label: "共有する",
      onAction: () =>
        shareContent({
          title: `${hospitalName}の口コミ`,
          text: "「リハ職の本音」で、職場の口コミを書きました。働いたことがある方は、ぜひ書いてみてください。",
          url: shareUrl(back, "kuchikomi-after-review", "kuchikomi"),
        }),
    });
    router.push(back);
  }

  async function remove() {
    if (!userId || submitting) return;
    if (!(await askConfirm("この口コミを削除します。元に戻せません。よろしいですか？", { okLabel: "削除する", danger: true }))) return;
    setSubmitting(true);
    const error = await deleteHospitalReview(hospitalId, userId);
    setSubmitting(false);
    if (error) {
      notify(error);
      return;
    }
    notify("口コミを削除しました");
    router.push(back);
  }

  const canPost = canPostWorkplaceReview(accountType, profession);
  const needsProfession = accountType === "general" && !profession;

  return (
    <div className="rounded-3xl border border-gray-100 bg-white p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-gray-900">{isEdit ? "口コミを編集する" : "口コミを投稿する"}</h1>
          <p className="mt-1 text-sm text-gray-600">{hospitalName}</p>
        </div>
        <Link href={back} aria-label="閉じる（施設のページへ戻る）" className="text-2xl leading-none text-gray-400 hover:text-gray-700">×</Link>
      </div>

      {state === "loading" && <p className="mt-4 text-sm text-gray-500" role="status">読み込み中…</p>}

      {state === "guest" && (
        <div className="mt-4">
          <p className="text-sm leading-7 text-gray-700">口コミは、匿名で書けます。無料・約1分で登録できます（職種・名前・メール・パスワード）。登録のあと、そのまま、この画面に戻って書けます。</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link href={`${KUCHIKOMI_REGISTER}&next=${encodeURIComponent(here)}`} className="rounded-full bg-relight-gradient px-5 py-2.5 text-sm font-bold">無料で登録する</Link>
            <Link href={`/kuchikomi/login?next=${encodeURIComponent(here)}`} className="rounded-full border border-gray-300 bg-white px-5 py-2.5 text-sm font-semibold text-gray-800">ログイン</Link>
          </div>
        </div>
      )}

      {state === "ready" && needsProfession && (
        <div className="mt-4">
          <p className="text-sm font-semibold text-gray-900">職種を選んでください（自己申告）</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" onClick={() => chooseProfession("ot")} className="rounded-full border border-gray-300 bg-white px-5 py-2.5 text-sm font-semibold text-gray-800 hover:border-gray-500">作業療法士</button>
            <button type="button" onClick={() => chooseProfession("st")} className="rounded-full border border-gray-300 bg-white px-5 py-2.5 text-sm font-semibold text-gray-800 hover:border-gray-500">言語聴覚士</button>
          </div>
        </div>
      )}

      {state === "ready" && !needsProfession && !canPost && (
        <p className="mt-4 rounded-2xl bg-gray-50 px-4 py-3 text-sm leading-6 text-gray-700">
          口コミを書けるのは、現役の理学療法士・作業療法士・言語聴覚士です。{accountType === "student" ? "学生の方は、実習先での経験を、アプリの病院ページの「実習生の声」に書けます。" : ""}
        </p>
      )}

      {state === "ready" && canPost && (
        <div className="mt-4 space-y-3">
          <ReviewFields {...{ group, scores, setScores, overallScore, setOverallScore, extra, setExtra, extraText, setExtraText, comment, setComment, isAnonymous, setIsAnonymous, topicInputs, setTopicInputs }} />

          <button onClick={submit} disabled={submitting} className="w-full rounded-full bg-relight-gradient py-2.5 text-sm font-medium disabled:opacity-50">
            {submitting ? "投稿中…" : "この内容で投稿する"}
          </button>
          {isEdit && (
            <button type="button" onClick={remove} disabled={submitting} className="w-full rounded-full border border-red-300 bg-white py-2.5 text-sm font-medium text-red-700 disabled:opacity-50">
              口コミを削除する
            </button>
          )}
        </div>
      )}
    </div>
  );
}
