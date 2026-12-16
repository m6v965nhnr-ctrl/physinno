"use client";

import { webUrl } from "@/lib/webUrl";
import { getLocalUser } from "@/lib/authUser";
import HospitalRecruitCard from "@/components/HospitalRecruitCard";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { track } from "@vercel/analytics";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { AccountType, canPostWorkplaceReview, getMyAccountType, getMyProfession } from "@/lib/account";
import InternshipReviews from "@/components/InternshipReviews";
import StudentHospitalActions from "@/components/StudentHospitalActions";
import {
  DiseaseRatio,
  Hospital,
  HospitalReview,
  REVIEW_TOPICS,
  REVIEW_SCORE_KEYS,
  REVIEW_SCORE_LABEL,
  AXIS_NOTE_PREFIX,
  topicLabel,
  deleteHospitalReview,
  getMyHideProfession,
  REVIEW_TOPIC_OTHER,
  listReviewTopics,
  type ReviewTopic,
  getIncomeByAge,
  type IncomeByAge,
  EMPTY_REVIEW_EXTRA,
  REVIEW_AXES,
  ReviewExtra,
  REVIEW_AXIS_LABEL,
  ReviewAxis,
  WORKPLACE_SIZE_LABEL,
  WorkplaceSize,
  isHospitalOrg,
  followHospital,
  getFollowerCount,
  getHospital,
  isFollowingHospital,
  listDiseaseRatios,
  listHospitalReviews,
  listPtsByHospital,
  setDiseaseRatios,
  unfollowHospital,
  updateRecruitmentInfo,
  upsertHospitalReview,
} from "@/lib/hospitals";
import { DISEASE_CATEGORIES } from "@/lib/diseaseCategories";
import DiseaseRatioPieChart from "@/components/DiseaseRatioPieChart";
import ReviewRadarChart from "@/components/ReviewRadarChart";
import ReviewFields, { validateReview } from "@/components/ReviewFields";
import HospitalQuestions, { type HospitalQuestion } from "@/components/HospitalQuestions";
import IncomeByAgeChart from "@/components/IncomeByAgeChart";
import { ProfessionCompare, RehabNumbers } from "@/components/hospital/ReviewInsights";
import { FACILITY_GROUP_LABEL, TYPE_ITEMS, facilityGroup, getRehabSummary, getScoresByProfession, recordLabel, unitLabel, type GroupScore, type RehabCount } from "@/lib/reviewItems";
import OrgPostCard from "@/components/OrgPostCard";
import { listOrgPosts, type OrgPost } from "@/lib/orgPosts";
import ReviewBars from "@/components/ReviewBars";
import StarRating from "@/components/StarRating";
import type { PtProfile } from "@/lib/types";
import { ptNameWithTitle } from "@/lib/format";
import { notify } from "@/lib/notify";
import { shareContent, shareUrl } from "@/lib/share";
import { askConfirm } from "@/lib/confirm";
import ReportButton from "@/components/ReportButton";
import { LoadingScreen } from "@/components/states";
import { useHospitalInitial } from "@/app/hospitals/[id]/HospitalInitial";
import { PROFESSION_LABEL, isProfession, type Profession } from "@/lib/account";
import { KUCHIKOMI_REGISTER } from "@/lib/kuchikomi";
import { useReviewFeedback } from "@/lib/reviewFeedback";
import Hideable from "@/components/Hideable";
import AdUnit from "@/components/AdUnit";

// 病院は「アカウント」ではなく、PTが作成・フォロー・口コミできる施設ページ。
// 病院側が自分で運営することは想定していない（PTが自分の勤務先として
// 登録し、他のPTがフォロー・職場環境の口コミを書ける場）。
function TabIcon({ name }: { name: string }) {
  const p = { width: 24, height: 24, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
  if (name === "top") return <svg {...p}><rect x="5" y="3" width="14" height="18" rx="1.5" /><path d="M9 7h1M14 7h1M9 11h1M14 11h1M9 15h1M14 15h1" /><path d="M11 21v-3h2v3" /></svg>;
  return <svg {...p}><rect x="3" y="8" width="18" height="12" rx="2" /><path d="M9 8V6a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" /><path d="M3 13h18" /></svg>;
}

// app: アプリの職場ページ（/hospitals/[id]）。kuchikomi: 職場口コミサイト（/kuchikomi/[id]）。画面は同じで、
// 戻り先・口コミを書く画面（アプリは、この画面の中のモーダル／口コミサイトは、専用の投稿画面）・登録の案内だけが違う
export type HospitalDetailVariant = "app" | "kuchikomi";

export default function HospitalDetail({ variant = "app" }: { variant?: HospitalDetailVariant }) {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;

  const [userId, setUserId] = useState<string | null>(null);
  const [isPt, setIsPt] = useState(false); // 口コミを書ける人（PT・OT・ST）
  const [myProfession, setMyProfession] = useState<Profession | null>(null);
  const [accountType, setAccountType] = useState<AccountType | null>(null);

  // サーバーで取得した基本情報があれば、最初の表示から出す（読み込み中の画面を挟まない）
  const initialHospital = useHospitalInitial();
  const [hospital, setHospital] = useState<Hospital | null>(initialHospital);
  const [notFound, setNotFound] = useState(false);
  const [pts, setPts] = useState<PtProfile[]>([]);
  const [followerCount, setFollowerCount] = useState(0);
  const [following, setFollowing] = useState(false);
  const [followBusy, setFollowBusy] = useState(false);

  const [tab, setTab] = useState<"top" | "reviews" | "posts" | "questions" | "recruit">("top");
  const [orgPosts, setOrgPosts] = useState<OrgPost[]>([]);
  const [questions, setQuestions] = useState<HospitalQuestion[]>([]);
  const [incomeByAge, setIncomeByAge] = useState<IncomeByAge[]>([]);
  const [topics, setTopics] = useState<ReviewTopic[]>([]);
  const [topicInputs, setTopicInputs] = useState<Record<string, string>>({});
  const [topicCat, setTopicCat] = useState<string | null>(null);
  const [reviews, setReviews] = useState<HospitalReview[]>([]);
  // 全体の件数・平均（ログインなしだと、口コミ一覧は3件までしか返らないので、集計用のRPCから取る）
  const [reviewTotal, setReviewTotal] = useState(0);
  const [reviewAvgs, setReviewAvgs] = useState<Record<string, number> | null>(null);
  // 数字の平均（年収など。3件以上の回答がそろった項目だけ、DBが返す）。ログインなしは、口コミ一覧が3件までなので、これを使う
  const [reviewNums, setReviewNums] = useState<Record<string, { n: number; v: number }> | null>(null);
  // 0 = まだ選んでいない（点数のバーは必須）
  const [scores, setScores] = useState<Record<ReviewAxis, number>>({
    work_environment: 0,
    education_system: 0,
    salary: 0,
    overtime: 0,
    paid_leave: 0,
    openness: 0,
  });
  const [overallScore, setOverallScore] = useState(0);
  const [extra, setExtra] = useState<ReviewExtra>(EMPTY_REVIEW_EXTRA);
  const [extraText, setExtraText] = useState({ annual_income: "", monthly_overtime_hours: "", annual_holidays: "", monthly_income: "", bonus_amount: "" });
  const [comment, setComment] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  // 口コミを書く: アプリはこの画面のモーダル、口コミサイトは、専用の投稿画面（×で口コミサイトに戻る）
  // 口コミを書く入口。書けるのは、登録した人だけ（登録なしでは書けない）。ゲストは、登録のあと、この施設の投稿画面へ進む
  const writeHref = `/kuchikomi/${id}/write`;
  // 登録していない人は、登録のあと、この施設の投稿画面へ進む
  const guestWriteHref = `${KUCHIKOMI_REGISTER}&next=${encodeURIComponent(writeHref)}`;
  const writeCta = (
    <div className="mt-3">
      {isPt ? (
        <button
          onClick={() => { track("facility_cta", { kind: "review_pt" }); openReview(); }}
          className="w-full rounded-full bg-relight-gradient px-4 py-3 text-sm font-bold text-white"
        >
          {reviews.some((r) => r.is_mine) ? "自分の口コミを編集する" : "匿名で口コミを書く"}
        </button>
      ) : (
        <Link
          rel="nofollow"
          href={userId ? writeHref : guestWriteHref}
          onClick={() => track("facility_cta", { kind: userId ? "review_other" : "register_review" })}
          className="block w-full rounded-full bg-relight-gradient px-4 py-3 text-center text-sm font-bold text-white"
        >
          匿名で口コミを書く
        </Link>
      )}
      {!userId && (
        <p className="mt-1.5 text-center text-[11px] leading-5 text-gray-500">
          無料・約1分で登録できます。お名前は表に出ません。登録のあと、そのまま、この施設の投稿画面に進めます。
          <Link rel="nofollow" href={`${variant === "kuchikomi" ? "/kuchikomi/login" : "/login"}?next=${encodeURIComponent(writeHref)}`} className="ml-1 underline">登録済みの方はログイン</Link>
        </p>
      )}
    </div>
  );
  const selfPath = variant === "kuchikomi" ? `/kuchikomi/${id}` : `/hospitals/${id}`;
  const openReview = () => {
    if (variant === "kuchikomi") router.push(`/kuchikomi/${id}/write`);
    else setReviewModalOpen(true);
  };
  const [professions, setProfessions] = useState<Record<string, string | null>>({});
  const [profFilter, setProfFilter] = useState<Profession | null>(null); // 口コミ一覧の、職種の絞り込み
  const [rehab, setRehab] = useState<RehabCount[]>([]);
  const [groupScores, setGroupScores] = useState<GroupScore[]>([]);

  // Escキーでモーダルを閉じる
  useEffect(() => {
    if (!reviewModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setReviewModalOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [reviewModalOpen]);

  // ホームの案内（?review=1）から来たときは、PTなら口コミ投稿のモーダルを最初から開く
  useEffect(() => {
    if (isPt && new URLSearchParams(window.location.search).get("review") === "1") {
      openReview();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPt]);

  const [diseaseRatios, setDiseaseRatiosState] = useState<DiseaseRatio[]>([]);
  const [canEditRatios, setCanEditRatios] = useState(false);
  const [editingRatios, setEditingRatios] = useState(false);
  const [ratioInputs, setRatioInputs] = useState<Record<string, string>>({});
  const [savingRatios, setSavingRatios] = useState(false);

  const [editingRecruitment, setEditingRecruitment] = useState(false);
  const [recruitmentInput, setRecruitmentInput] = useState("");
  const [savingRecruitment, setSavingRecruitment] = useState(false);

  const [loading, setLoading] = useState(!initialHospital);
  // 在籍PT・口コミ・疾患比率などの取得が終わったか（基本情報は、サーバーから先に出る）
  const [dataReady, setDataReady] = useState(!initialHospital);
  // 口コミの「参考になった」と閲覧数（口コミの一覧が見えているときだけ数える）
  const feedback = useReviewFeedback(reviews.map((r) => r.id), tab === "reviews" && dataReady);

  async function loadQuestions() {
    const { data } = await supabase.rpc("list_hospital_questions", { p_hospital: id });
    setQuestions((data ?? []) as HospitalQuestion[]);
  }

  async function load() {
    if (!initialHospital) setLoading(true);

    const h = await getHospital(id);
    if (!h) {
      setNotFound(true);
      setLoading(false);
      return;
    }
    setHospital(h);
    supabase.rpc("get_hospital_review_professions", { p_hospital: id }).then(({ data }) => {
      setProfessions(Object.fromEntries(((data ?? []) as { review_id: string; profession: string | null }[]).map((x) => [x.review_id, x.profession])));
    });
    getIncomeByAge(id).then(setIncomeByAge);
    loadReviewNums();
    loadInsights();
    supabase.rpc("get_hospital_review_stats", { p_hospital: id }).then(({ data }) => {
      const row = (Array.isArray(data) ? data[0] : data) as Record<string, number | string | null> | undefined;
      if (!row) return;
      setReviewTotal(Number(row.review_count ?? 0));
      setReviewAvgs(Object.fromEntries(Object.entries(row).map(([k, v]) => [k, Number(v ?? 0)])));
    });
    listOrgPosts({ hospitalId: id, limit: 20 }).then(setOrgPosts);
    listReviewTopics(id).then((t) => {
      setTopics(t);
      setTopicInputs(Object.fromEntries(t.filter((x) => x.is_mine).map((x) => [x.category, x.body])));
    });

    const [ptList, count, reviewList, ratios] = await Promise.all([
      listPtsByHospital(id),
      getFollowerCount(id),
      listHospitalReviews(id),
      listDiseaseRatios(id),
    ]);

    setPts(ptList);
    setFollowerCount(count);
    setReviews(reviewList);
    setDiseaseRatiosState(ratios);

    const {
      data: { user },
    } = await getLocalUser();

    if (user) {
      setUserId(user.id);
      const myType = await getMyAccountType(user.id);
      setAccountType(myType);
      if (myType === "pt" || myType === "student") loadQuestions();
      // 口コミを書けるのは、PT・作業療法士・言語聴覚士（?review=1 のときは、下のeffectで投稿画面を開く）
      const prof = await getMyProfession(user.id);
      setMyProfession(prof);
      setIsPt(canPostWorkplaceReview(myType, prof));
      setFollowing(await isFollowingHospital(id, user.id));
      // 疾患比率・採用情報を編集できるのは、この施設にひもづいた承認済みの組織（採用アカウント）だけ
      setCanEditRatios(await isHospitalOrg(id));

      const mine = reviewList.find((r) => r.is_mine);
      if (mine) {
        setScores({
          work_environment: mine.work_environment,
          education_system: mine.education_system,
          salary: mine.salary,
          overtime: mine.overtime,
          paid_leave: mine.paid_leave,
          openness: mine.openness,
        });
        setOverallScore(mine.overall_score);
        setExtra({
          women_friendly: mine.women_friendly ?? null,
          hide_profession: false,
          employment_type: mine.employment_type ?? null,
          annual_income: mine.annual_income ?? null,
          monthly_overtime_hours: mine.monthly_overtime_hours ?? null,
          annual_holidays: mine.annual_holidays ?? null,
          age_band: mine.age_band ?? null,
          recommend: mine.recommend,
          daily_units_band: mine.daily_units_band,
          record_timing: mine.record_timing,
          type_scores: mine.type_scores,
          monthly_income: mine.monthly_income,
          bonus_amount: mine.bonus_amount,
          tenure_start_year: mine.tenure_start_year,
          tenure_end_year: mine.tenure_end_year,
          recommend_tags: mine.recommend_tags ?? [],
        });
        setExtraText({
          annual_income: mine.annual_income != null ? String(mine.annual_income) : "",
          monthly_overtime_hours: mine.monthly_overtime_hours != null ? String(mine.monthly_overtime_hours) : "",
          annual_holidays: mine.annual_holidays != null ? String(mine.annual_holidays) : "",
          monthly_income: mine.monthly_income != null ? String(mine.monthly_income) : "",
          bonus_amount: mine.bonus_amount != null ? String(mine.bonus_amount) : "",
        });
        setComment(mine.comment ?? "");
        setIsAnonymous(mine.is_anonymous);
        // 職種の非公開の設定は、本人の行から読む（読み終わる前の保存で、公開に戻らないよう、ここで待つ）
        const hideProfession = await getMyHideProfession(id, user!.id);
        setExtra((p) => ({ ...p, hide_profession: hideProfession }));
      }
    }

    setLoading(false);
    setDataReady(true);
  }

  // 通知などから「?tab=questions」で開いたときは、そのタブを最初に出す
  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("tab");
    if (t === "reviews" || t === "posts" || t === "questions" || t === "recruit") setTab(t);
  }, []);

  useEffect(() => {
    if (id) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function handleDeleteReview() {
    if (!userId || submitting) return;
    if (!(await askConfirm("この口コミを削除します。元に戻せません。よろしいですか？", { okLabel: "削除する", danger: true }))) return;
    setSubmitting(true);
    const error = await deleteHospitalReview(id, userId);
    if (error) {
      setSubmitting(false);
      notify(error);
      return;
    }
    notify("口コミを削除しました");
    // 入力欄に消した内容が残らないよう、読み込み直す
    window.location.reload();
  }

  // リハ職の数字と、項目ごとの平均（全体・職種別）
  function loadInsights() {
    getRehabSummary(id).then(setRehab);
    getScoresByProfession(id).then(setGroupScores);
  }

  // 年収・残業などの平均（件数がそろった項目だけ、DBが返す）
  function loadReviewNums() {
    supabase.rpc("get_hospital_review_numbers", { p_hospital: id }).then(({ data }) => {
      setReviewNums(Object.fromEntries(((data ?? []) as { kind: string; n: number | string; avg_value: number | string }[]).map((r) => [r.kind, { n: Number(r.n), v: Number(r.avg_value) }])));
    });
  }

  async function handleToggleFollow() {
    if (!userId) {
      notify("ログインしてください");
      return;
    }

    setFollowBusy(true);
    const error = following
      ? await unfollowHospital(id, userId)
      : await followHospital(id, userId);
    setFollowBusy(false);

    if (error) {
      notify(error);
      return;
    }

    setFollowing(!following);
    setFollowerCount((prev) => prev + (following ? -1 : 1));
  }

  async function handleSubmitReview() {
    if (!userId) {
      notify("ログインしてください");
      return;
    }

    const checked = validateReview(extra, extraText, topicInputs, { scores, overallScore, comment });
    if (checked.error !== null) {
      notify(checked.error);
      return;
    }

    setSubmitting(true);
    const error = await upsertHospitalReview({
      hospitalId: id,
      userId,
      scores,
      overallScore,
      comment,
      isAnonymous,
      extra: checked.extra,
      topics: topicInputs,
    });
    setSubmitting(false);

    if (error) {
      notify(error);
      return;
    }

    notify("口コミを投稿しました。同じ職場の方にも、教えませんか", "info", {
      label: "共有する",
      onAction: () =>
        shareContent({
          title: `${hospital?.name ?? "職場"}の口コミ`,
          text: "「リハ職の本音」で、職場の口コミを書きました。働いたことがある方は、ぜひ書いてみてください。",
          url: shareUrl(`/kuchikomi/${id}`, "kuchikomi-after-review", "kuchikomi"),
        }),
    });
    getIncomeByAge(id).then(setIncomeByAge);
    loadReviewNums();
    loadInsights();
    listReviewTopics(id).then(setTopics);
    setReviewModalOpen(false);
    setReviews(await listHospitalReviews(id));
  }

  // 疾患比率・採用情報を編集できるのは、この施設にひもづいた承認済みの組織（採用アカウント）だけ
  async function ensureCanEdit(): Promise<boolean> {
    if (canEditRatios) return true;
    notify("疾患比率・採用情報を編集できるのは、この施設の採用アカウントだけです（組織を登録して、この職場ページにひもづけてください）");
    return false;
  }

  async function openRatioEditor() {
    if (!(await ensureCanEdit())) return;
    const current: Record<string, string> = {};
    for (const category of DISEASE_CATEGORIES) {
      const existing = diseaseRatios.find((r) => r.category === category);
      current[category] = existing ? String(existing.percentage) : "0";
    }
    setRatioInputs(current);
    setEditingRatios(true);
  }

  async function handleSaveRatios() {
    if (!userId) return;

    setSavingRatios(true);
    const error = await setDiseaseRatios(
      id,
      userId,
      DISEASE_CATEGORIES.map((category) => ({
        category,
        percentage: Number(ratioInputs[category]) || 0,
      }))
    );
    setSavingRatios(false);

    if (error) {
      notify(error);
      return;
    }

    notify("疾患比率を更新しました");
    setDiseaseRatiosState(await listDiseaseRatios(id));
    setEditingRatios(false);
  }

  async function openRecruitmentEditor() {
    if (!(await ensureCanEdit())) return;
    setRecruitmentInput(hospital?.recruitment_info ?? "");
    setEditingRecruitment(true);
  }

  async function handleSaveRecruitment() {
    setSavingRecruitment(true);
    const error = await updateRecruitmentInfo(id, recruitmentInput);
    setSavingRecruitment(false);

    if (error) {
      notify(error);
      return;
    }

    notify("採用情報を更新しました");
    setHospital((prev) =>
      prev ? { ...prev, recruitment_info: recruitmentInput.trim() || null } : prev
    );
    setEditingRecruitment(false);
  }

  if (loading) {
    return (
      <LoadingScreen />
    );
  }

  if (notFound || !hospital) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#fafafa] px-6">
        <p className="text-sm text-gray-500">この病院は見つかりませんでした</p>
      </main>
    );
  }

  // ログインなしは、口コミ一覧が3件までなので、件数・平均は、全体の集計値を使う
  const gated = reviewTotal > reviews.length;
  const reviewCount = Math.max(reviews.length, reviewTotal);
  const averageRating =
    gated && reviewAvgs
      ? reviewAvgs.avg_overall
      : reviews.length > 0
        ? reviews.reduce((sum, r) => sum + r.overall_score, 0) / reviews.length
        : null;

  // 数字で答えてもらった項目の平均（少人数で個人が特定されないよう、3件以上そろったものだけ出す）
  const avgOf = (pick: (r: HospitalReview) => number | null | undefined, kind: string) => {
    if ((gated || kind === "annual_income" || kind === "monthly_income" || kind === "bonus_amount") && reviewNums) return reviewNums[kind] ? { avg: reviewNums[kind].v, n: reviewNums[kind].n } : null;
    const vals = reviews.map(pick).filter((v): v is number => typeof v === "number");
    return vals.length >= 3 ? { avg: vals.reduce((a, b) => a + b, 0) / vals.length, n: vals.length } : null;
  };
  const reviewStats = [
    { label: "年収（口コミの平均）", s: avgOf((r) => r.annual_income, "annual_income"), fmt: (v: number) => `${Math.round(v)}万円` },
    { label: "月額（口コミの平均）", s: avgOf((r) => r.monthly_income, "monthly_income"), fmt: (v: number) => `${Math.round(v)}万円` },
    { label: "ボーナス（口コミの平均）", s: avgOf((r) => r.bonus_amount, "bonus_amount"), fmt: (v: number) => `${Math.round(v)}万円` },
    { label: "月の残業（平均）", s: avgOf((r) => r.monthly_overtime_hours, "monthly_overtime_hours"), fmt: (v: number) => `${Math.round(v)}時間` },
    { label: "年間休日（平均）", s: avgOf((r) => r.annual_holidays, "annual_holidays"), fmt: (v: number) => `${Math.round(v)}日` },
  ]
    .filter((x) => x.s)
    .map((x) => ({ label: x.label, value: x.fmt(x.s!.avg), n: x.s!.n }));

  // 項目ごとの平均点（レーダーチャート用）
  const baseAverages = REVIEW_AXES.map((axis) => ({
    label: REVIEW_AXIS_LABEL[axis],
    value:
      gated && reviewAvgs
        ? reviewAvgs[`avg_${axis}`] ?? 0
        : reviews.length > 0
          ? reviews.reduce((sum, r) => sum + r[axis], 0) / reviews.length
          : 0,
  }));

  // 男女平等は、答えがある口コミだけで平均する（答えがなければ、軸を出さない）
  const genderScores = reviews.map((r) => r.women_friendly).filter((v): v is number => typeof v === "number");
  const genderAverage = gated && reviewNums?.women_friendly ? reviewNums.women_friendly.v : genderScores.length ? genderScores.reduce((a, b) => a + b, 0) / genderScores.length : null;
  // 「人に紹介できる」と、施設の種類ごとの項目は、全員分の平均（DBで集計）を使う
  const overallAvg = (key: string) => groupScores.find((g) => g.grp === "all" && g.item === key)?.avg_score;
  const recommendAverage = overallAvg("recommend");
  const axisAverages = [
    ...baseAverages,
    ...(genderAverage == null ? [] : [{ label: REVIEW_SCORE_LABEL.women_friendly, value: genderAverage }]),
    ...(recommendAverage == null ? [] : [{ label: REVIEW_SCORE_LABEL.recommend, value: recommendAverage }]),
  ];
  const group = facilityGroup(hospital.facility_category, hospital.facility_type);
  const typeItems = group ? TYPE_ITEMS[group] : [];
  const typeLabel = Object.fromEntries(typeItems.map((t) => [t.key, t.label]));
  const typeAverages = typeItems.flatMap((t) => {
    const v = overallAvg(t.key);
    return v == null ? [] : [{ label: t.label, value: v }];
  });
  const compareItems = [{ key: "overall_score", label: "総合" }, ...REVIEW_SCORE_KEYS.map((k) => ({ key: k, label: REVIEW_SCORE_LABEL[k] })), ...typeItems];
  const shownReviews = profFilter ? reviews.filter((r) => professions[r.id] === profFilter) : reviews;
  const filterChoices = (["pt", "ot", "st"] as const).filter((pf) => reviews.some((r) => professions[r.id] === pf));

  return (
    <main className={`bg-[#fafafa] px-5 ${variant === "kuchikomi" ? "pb-12 pt-3" : "min-h-screen py-8 pb-28"}`}>
      <div className="mx-auto max-w-2xl">
        <Link href={variant === "kuchikomi" ? "/kuchikomi" : "/pts"} className="text-sm text-gray-400 hover:text-gray-700">
          {variant === "kuchikomi" ? "← 職場口コミのトップ" : "← 探すに戻る"}
        </Link>

        <div className="mt-3 rounded-3xl border border-gray-100 bg-white p-4 sm:p-6">
          <h1 className="text-xl font-semibold leading-snug text-gray-900 sm:text-2xl" style={{ textWrap: "wrap" }}>
            {hospital.name}
          </h1>

          <p className="mt-0.5 text-sm text-gray-500">
            {variant === "kuchikomi" ? (
              hospital.prefecture
            ) : hospital.prefecture ? (
              <Link href={`/hospital-areas/${encodeURIComponent(hospital.prefecture)}`} className="underline underline-offset-2 hover:text-gray-800">
                {hospital.prefecture}
              </Link>
            ) : null}
            {hospital.prefecture && hospital.city ? " " : null}
            {hospital.city ?? (hospital.prefecture ? null : "地域未設定")}
            {hospital.size && (
              <>
                {" ・ "}
                {WORKPLACE_SIZE_LABEL[hospital.size as WorkplaceSize] ?? hospital.size}
              </>
            )}
          </p>
          {hospital.facility_category && (
            <p className="mt-1 text-xs text-gray-500">
              {hospital.facility_category}
              {hospital.facility_type ? ` ・ ${hospital.facility_type}` : ""}
            </p>
          )}

          {(hospital.address || hospital.phone || hospital.email) && (
            <p className="mt-1 text-xs text-gray-400">
              {[hospital.address, hospital.phone, hospital.email]
                .filter(Boolean)
                .join(" ・ ")}
            </p>
          )}

          {/* 公式サイト・フォロー・件数を、1つの行に（縦に長くならないように） */}
          <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-2">
            {hospital.website && hospital.website_status !== "dead" ? (
              <a
                href={webUrl(hospital.website)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-full border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
              >
                🌐 公式サイト
              </a>
            ) : (
              // 登録されたURLが開けなくなっているとき（定期チェックで確認）は、リンクを出さず、検索へ案内する
              <a
                href={`https://www.google.com/search?q=${encodeURIComponent(`${hospital.name} ${hospital.city ?? ""} 公式サイト`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-full border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
              >
                🔎 公式サイトを検索
              </a>
            )}
            <button
              onClick={handleToggleFollow}
              disabled={followBusy}
              className={`rounded-full px-4 py-1.5 text-xs font-medium transition disabled:opacity-50 ${
                following
                  ? "border border-gray-300 bg-white text-gray-700"
                  : "bg-relight-gradient text-white"
              }`}
            >
              {following ? "フォロー中" : "＋ フォローする"}
            </button>
            <span className="text-xs text-gray-600">
              フォロワー {followerCount}人
              {averageRating !== null && <> ・ 総合 {averageRating.toFixed(1)}/10（{reviewCount}件）</>}
            </span>
          </div>

          {accountType === "student" && (
            <StudentHospitalActions hospitalId={hospital.id} hospitalName={hospital.name} />
          )}
        </div>

        {/* 検索から来た人が、スクロールせずに「書ける」と分かるように。最初から出し、ログイン済みの人にだけ、読み込みのあと消す */}
        {variant === "kuchikomi" && !userId && (
          <div className="mt-3 rounded-2xl border border-teal-200 bg-teal-50/70 p-3.5">
            <p className="text-sm font-bold leading-6 text-gray-900">転職や就活で悩むリハ職のために、口コミを書きませんか？</p>
            <p className="mt-0.5 text-xs leading-5 text-gray-700">
              {/* 件数は、読み込みが終わってから出す（読み込み前は0件に見えて、口コミのある施設で、嘘になるため） */}
              {!dataReady ? "" : reviewCount === 0 ? "この職場の口コミは、まだありません。あなたが最初の1件に。" : reviewCount < 10 ? `この職場の口コミは${reviewCount}件。あなたの1件で、実態がもっと見えてきます。` : `この職場の口コミは${reviewCount}件。新しい声が、いまの様子を伝えます。`}
              あなたの口コミで助かる人がいます。
            </p>
            {writeCta}
            <p className="mt-1 text-center text-[11px]"><Link href="/kuchikomi/why-write" className="font-semibold text-gray-700 underline">なぜ口コミが必要？ くわしく見る</Link></p>
          </div>
        )}

        {dataReady && (
          <div role="tablist" aria-label="ページの切り替え" className="mt-3 flex overflow-hidden rounded-2xl bg-relight-gradient text-center text-xs font-semibold text-white">
            {([["top", "TOP", null], ["reviews", "口コミ", reviewCount], ["questions", "質問", questions.length], ["posts", "投稿", orgPosts.length], ["recruit", "採用情報", null]] as const).map(([key, label, n]) => (
              <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)} className={`flex flex-1 flex-col items-center gap-1 px-1 py-2.5 ${tab === key ? "bg-white text-gray-900" : ""}`}>
                {n !== null ? (
                  <span className={`flex h-6 min-w-9 items-center justify-center rounded-md border px-1.5 text-[11px] ${tab === key ? "border-gray-400" : "border-white/80"}`}>{n}</span>
                ) : (
                  <TabIcon name={key} />
                )}
                <span>{label}</span>
              </button>
            ))}
          </div>
        )}

        {!dataReady && <p className="mt-6 text-center text-sm text-gray-500">口コミ・疾患比率を読み込み中…</p>}

        {dataReady && (
          <>
        {variant === "app" && tab === "top" && pts.length > 0 && (
          <section className="mt-3 rounded-3xl border border-gray-100 bg-white p-4 sm:mt-5 sm:p-6">
            <h2 className="text-sm font-semibold text-gray-500">在籍PT</h2>
            <div className="mt-3 space-y-2">
              {pts.map((pt) => (
                <Link
                  key={pt.id}
                  href={`/pts/${pt.id}`}
                  className="block rounded-2xl border border-gray-100 p-3 hover:border-gray-300"
                >
                  <p className="text-sm font-semibold text-gray-900">
                    {ptNameWithTitle(pt.full_name)}
                  </p>
                  <p className="mt-0.5 text-xs text-gray-500">
                    ⭐ {pt.rating || 0}（{pt.review_count || 0}件） ・ {pt.specialty}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        )}

        {(tab === "top" || tab === "reviews") && (
        <section className="mt-3 rounded-3xl border border-gray-100 bg-white p-4 sm:mt-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-gray-500">{tab === "top" ? "職場の総合評価" : "職場口コミ"}</h2>

            {isPt ? (
              <button
                onClick={openReview}
                className="shrink-0 rounded-full bg-relight-gradient px-4 py-2 text-xs font-medium text-white"
              >
                {reviews.some((r) => r.is_mine) ? "口コミを編集する" : "口コミを投稿する"}
              </button>
            ) : accountType === "general" && !myProfession ? (
              <Link href={`/kuchikomi/${id}/write`} className="shrink-0 rounded-full bg-relight-gradient px-4 py-2 text-xs font-medium text-white">
                職種を選んで、匿名で口コミを書く
              </Link>
            ) : !userId ? (
              <Link
                rel="nofollow"
                href={guestWriteHref}
                onClick={() => track("facility_cta", { kind: "register_review_card" })}
                className="shrink-0 rounded-full bg-relight-gradient px-4 py-2 text-xs font-medium text-white"
              >
                匿名で口コミを書く
              </Link>
            ) : (
              <span className="text-[11px] text-gray-400">
                {accountType === "student" ? "投稿は現役のPT・OT・STのみ（学生は上の「実習生の声」へ）" : "投稿はPT・OT・STのアカウントのみ"}
              </span>
            )}
          </div>

          {tab === "top" && dataReady && reviews.length === 0 && (
            <div className="mt-4 rounded-2xl border border-dashed border-gray-300 p-3">
              <p className="text-center text-xs font-semibold text-gray-700">
                参考表示（実際の評価ではありません）
              </p>
              <ReviewRadarChart
                items={REVIEW_SCORE_KEYS.map((k) => ({ label: REVIEW_SCORE_LABEL[k], value: 5 }))}
              />
              <p className="mt-1 text-center text-[11px] leading-5 text-gray-500">
                まだ口コミがないため、仮に10点満点の5点で描いた形です。口コミが集まると、実際の平均に切り替わります。
              </p>

              {/* 空のページを、口コミ・登録の入口にする */}
              <div className="mt-3 space-y-2">
                {writeCta}
                {variant === "app" && (
                <Link
                  href={userId ? "/org" : "/for-org"}
                  onClick={() => track("facility_cta", { kind: "org" })}
                  className="block w-full rounded-full border border-gray-300 bg-white px-4 py-2.5 text-center text-sm font-medium text-gray-800"
                >
                  採用担当の方はこちら（無料で求人掲載・ページ運営）
                </Link>
                )}
              </div>
            </div>
          )}

          {tab === "top" && reviews.length > 0 && (
            <div className="mt-2">
              {averageRating !== null && (
                <div className="mb-1 flex items-end justify-center gap-3 rounded-2xl bg-gray-50 py-2">
                  <div className="text-center">
                    <p className="text-[11px] font-semibold text-gray-500">総合評価</p>
                    <p className="text-4xl font-extrabold leading-none tracking-tight text-gray-900">
                      {averageRating.toFixed(1)}
                      <span className="ml-1 text-sm font-semibold text-gray-500">/ 10</span>
                    </p>
                  </div>
                  <div className="pb-0.5 text-left">
                    <StarRating score={averageRating} className="text-xl" />
                    <p className="mt-1 text-[11px] text-gray-500">{reviewCount}件の口コミ</p>
                  </div>
                </div>
              )}
              <ReviewRadarChart items={axisAverages} />
              <ReviewBars items={axisAverages} />
              <p className="mt-2 text-center text-xs text-gray-500">
                {reviewCount}件の口コミの平均（10点満点）
                {averageRating !== null && (
                  <>
                    ・総合 <span className="font-semibold text-gray-900">{averageRating.toFixed(1)}</span>
                  </>
                )}
              </p>
            </div>
          )}

          {tab === "top" && reviewStats.length > 0 && (
            <dl className="mt-3 grid grid-cols-2 gap-2 text-center">
              {reviewStats.map((st) => (
                <div key={st.label} className="rounded-2xl bg-gray-50 px-3 py-2">
                  <dt className="text-[11px] text-gray-500">{st.label}</dt>
                  <dd className="text-sm font-semibold text-gray-900">{st.value}</dd>
                  <dd className="text-[10px] text-gray-400">{st.n}件の回答</dd>
                </div>
              ))}
            </dl>
          )}

          {tab === "top" && reviews.length > 0 && (
            <>
              {typeAverages.length > 0 && (
                <div className="mt-4">
                  <h3 className="text-sm font-semibold text-gray-900">{group && FACILITY_GROUP_LABEL[group]}ならではの項目</h3>
                  <ReviewBars items={typeAverages} />
                </div>
              )}
              <RehabNumbers rows={rehab} />
              <ProfessionCompare scores={groupScores} items={compareItems} />
              <Link href="/kuchikomi/ranking" className="mt-3 block text-center text-xs font-semibold text-gray-700 underline">項目ごとのランキングを見る</Link>
            </>
          )}

          {tab === "top" && reviews.length > 0 && writeCta}

          {isPt && reviewModalOpen && typeof document !== "undefined" && createPortal(
            <div
              className="fixed inset-0 z-[10000] flex items-end justify-center bg-black/40 sm:items-center"
              onClick={() => setReviewModalOpen(false)}
              role="dialog"
              aria-modal="true"
              aria-label="口コミを投稿する"
            >
              <div
                className="max-h-[85dvh] w-full max-w-lg space-y-3 overflow-y-auto overscroll-contain rounded-t-3xl bg-white p-5 pb-[calc(2rem+env(safe-area-inset-bottom))] sm:rounded-3xl"
                onClick={(e) => e.stopPropagation()}
              >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-gray-900">
                  {reviews.some((r) => r.is_mine) ? "口コミを編集する" : "口コミを投稿する"}
                </h3>
                <button
                  onClick={() => setReviewModalOpen(false)}
                  className="text-xl leading-none text-gray-400 hover:text-gray-700"
                  aria-label="閉じる"
                >
                  ×
                </button>
              </div>
              <ReviewFields {...{ group, scores, setScores, overallScore, setOverallScore, extra, setExtra, extraText, setExtraText, comment, setComment, isAnonymous, setIsAnonymous, topicInputs, setTopicInputs }} />

              <button
                onClick={handleSubmitReview}
                disabled={submitting}
                className="w-full rounded-full bg-relight-gradient py-2.5 text-sm font-medium text-white disabled:opacity-50"
              >
                {submitting ? "投稿中…" : "この内容で投稿する"}
              </button>
              {reviews.some((r) => r.is_mine) && (
                <button type="button" onClick={handleDeleteReview} disabled={submitting} className="w-full rounded-full border border-red-300 bg-white py-2.5 text-sm font-medium text-red-700 disabled:opacity-50">
                  口コミを削除する
                </button>
              )}
              </div>
            </div>
          , document.body)}

          {tab !== "reviews" && reviews.length > 0 && (
            <button type="button" onClick={() => setTab("reviews")} className="mt-3 w-full rounded-full border border-gray-300 bg-white py-2 text-sm font-medium text-gray-700">口コミを読む（{reviewCount}件）</button>
          )}

          {reviews.length > 0 && (
            <div className="mt-2">
              <button type="button" onClick={() => setTab("questions")} className="w-full rounded-full border border-gray-900 bg-white py-2 text-sm font-bold text-gray-900">口コミを書いた人に、匿名で質問する</button>
              <p className="mt-1 text-center text-[11px] leading-4 text-gray-500">お知らせを受け取る設定の人に届きます。返事がないこともあります。</p>
            </div>
          )}

          {tab === "reviews" && (() => {
            const legacy = reviews.filter((r) => r.comment).map((r) => ({ id: r.id, body: r.comment as string, created_at: r.created_at }));
            const count = (k: string) => (k === REVIEW_TOPIC_OTHER ? legacy.length : topics.filter((x) => x.category === k).length);
            const items = topicCat === null ? [] : topicCat === REVIEW_TOPIC_OTHER ? legacy : topics.filter((x) => x.category === topicCat);
            return (
              <div className="mt-4">
                <p className="rounded-xl bg-gray-100 py-2 text-center text-sm font-bold text-gray-800">職場口コミ（{reviewCount}件）</p>
                <p className="mt-3 text-[11px] text-gray-500">知りたい項目を選ぶと、その項目の口コミだけを読めます</p>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {[...REVIEW_TOPICS.map((t) => t.key), REVIEW_TOPIC_OTHER].map((k) => (
                    <button key={k} type="button" onClick={() => setTopicCat(topicCat === k ? null : k)} aria-pressed={topicCat === k} className={`rounded-lg border px-2 py-3 text-center text-sm font-semibold ${topicCat === k ? "border-transparent bg-relight-gradient text-white" : "border-gray-200 bg-white text-gray-800"}`}>
                      {k}
                      <span className={`block text-xs font-normal ${topicCat === k ? "text-white/90" : "text-gray-500"}`}>（{count(k)}件）</span>
                    </button>
                  ))}
                </div>
                {topicCat !== null && (
                  <div className="mt-3 space-y-2">
                    {items.length === 0 && <p className="text-sm text-gray-400">この項目の口コミは、まだありません</p>}
                    {items.map((x) => (
                      <Hideable key={x.id} type={topicCat === REVIEW_TOPIC_OTHER ? "hospital_review" : "hospital_review_topic"} id={x.id}>
                        <div className="rounded-2xl border border-gray-100 p-4">
                          <p className="text-[11px] text-gray-400">{topicCat}　{new Date(x.created_at).toLocaleDateString("ja-JP", { timeZone: "Asia/Tokyo" })}</p>
                          <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-gray-700">{x.body}</p>
                          {userId && topicCat !== REVIEW_TOPIC_OTHER && !(x as ReviewTopic).is_mine && (
                            <div className="mt-2 text-right"><ReportButton targetType="hospital_review_topic" targetId={x.id} /></div>
                          )}
                        </div>
                      </Hideable>
                    ))}
                  </div>
                )}
                <p className="mt-5 text-xs font-semibold text-gray-500">投稿ごとに読む</p>
              </div>
            );
          })()}

          <div className={`mt-2 space-y-3 ${tab === "reviews" ? "" : "hidden"}`}>
            {reviews.length === 0 && (
              <p className="text-sm text-gray-400">まだ口コミはありません</p>
            )}

            <p className="text-[11px] leading-5 text-gray-400">
              事実と異なる口コミや、権利を侵害する口コミは、各口コミの「通報」から運営へ連絡できます。病院の関係者の方は{" "}
              <Link href="/contact" className="underline">
                運営へのメッセージ
              </Link>
              から削除・訂正を申し出られます。
            </p>

            {filterChoices.length > 0 && (
              <div role="group" aria-label="職種で絞る" className="flex flex-wrap gap-1.5">
                {[null, ...filterChoices].map((pf) => (
                  <button key={pf ?? "all"} type="button" aria-pressed={profFilter === pf} onClick={() => setProfFilter(pf)} className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${profFilter === pf ? "border-transparent bg-relight-gradient" : "border-gray-300 bg-white text-gray-800"}`}>
                    {pf ? `${PROFESSION_LABEL[pf]}の口コミ` : "すべて"}
                  </button>
                ))}
              </div>
            )}

            {shownReviews.map((r) => (
              <Hideable key={r.id} type="hospital_review" id={r.id}>
                <div className="rounded-2xl border border-gray-100 p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-gray-900">
                      総合 {r.overall_score} / 10
                    </p>
                    <span className="flex items-center gap-1.5">
                      {professions[r.id] === "hidden" && (
                        <span className="rounded-full border border-gray-200 px-2.5 py-0.5 text-[11px] text-gray-500">職種非公開</span>
                      )}
                      {isProfession(professions[r.id]) && (
                        <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-[11px] font-semibold text-gray-700">{PROFESSION_LABEL[professions[r.id] as Profession]}</span>
                      )}
                      {r.is_anonymous && (
                        <span className="rounded-full border border-gray-200 px-2.5 py-0.5 text-[11px] text-gray-500">
                          匿名
                        </span>
                      )}
                    </span>
                  </div>

                  <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-gray-500">
                    {REVIEW_SCORE_KEYS.map((k) => r[k] != null && (
                      <span key={k}>
                        {REVIEW_SCORE_LABEL[k]} {r[k]}
                      </span>
                    ))}
                  </div>

                  {Object.keys(r.type_scores ?? {}).some((k) => typeLabel[k]) && (
                    <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-gray-500">
                      {Object.entries(r.type_scores ?? {}).map(([k, v]) => typeLabel[k] && (
                        <span key={k}>{typeLabel[k]} {v}</span>
                      ))}
                    </div>
                  )}

                  {topics.filter((t) => t.review_id === r.id && t.category.startsWith(AXIS_NOTE_PREFIX)).map((t) => (
                    <p key={t.id} className="mt-1 text-xs leading-5 text-gray-700">
                      <span className="font-semibold">{topicLabel(t.category)}：</span>{t.body}
                    </p>
                  ))}

                  {(r.employment_type || r.monthly_overtime_hours != null || r.annual_holidays || r.daily_units_band || r.record_timing || r.tenure_start_year) && (
                    <p className="mt-2 text-xs text-gray-700">
                      {[
                        r.employment_type,
                        r.monthly_overtime_hours != null ? `残業 月${r.monthly_overtime_hours}時間` : null,
                        r.annual_holidays ? `年間休日 ${r.annual_holidays}日` : null,
                        r.daily_units_band ? `1日 ${unitLabel(r.daily_units_band)}` : null,
                        r.record_timing ? `記録: ${recordLabel(r.record_timing)}` : null,
                        r.tenure_start_year ? `在籍 ${r.tenure_start_year}〜${r.tenure_end_year ?? "現在"}年` : null,
                      ]
                        .filter(Boolean)
                        .join(" ・ ")}
                    </p>
                  )}

                  {(r.recommend_tags ?? []).length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {(r.recommend_tags ?? []).map((tag) => (
                        <span key={tag} className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-semibold text-gray-700">{tag}</span>
                      ))}
                    </div>
                  )}

                  {r.comment && (
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-gray-700">
                      {r.comment}
                    </p>
                  )}

                  <div className="mt-2 flex items-center justify-between gap-2">
                    {(() => {
                      const fb = feedback.state[r.id];
                      const n = fb?.n ?? 0;
                      if (r.is_mine || !userId) {
                        // 自分の口コミと、ログインなしの人には、人数だけを出す（押せるのは、ログイン中の他の人）
                        return n > 0 ? <span className="text-xs text-gray-500">{n}人の参考になりました</span> : <span />;
                      }
                      return (
                        <button
                          type="button"
                          aria-pressed={fb?.marked ?? false}
                          onClick={() => feedback.toggle(r.id)}
                          className={`min-h-9 rounded-full border px-3 text-xs font-semibold transition ${fb?.marked ? "border-brand-500 bg-brand-50 text-brand-800" : "border-gray-300 bg-white text-gray-700 hover:border-gray-500"}`}
                        >
                          {fb?.marked ? "✓ 参考になった" : "参考になった"}{n > 0 ? `　${n}` : ""}
                        </button>
                      );
                    })()}
                    {userId && !r.is_mine && <ReportButton targetType="hospital_review" targetId={r.id} />}
                  </div>
                </div>
              </Hideable>
            ))}

            {!userId && gated && (
              <div className="rounded-2xl bg-relight-gradient p-4 text-center">
                <p className="text-sm font-bold text-gray-900">ほかの{reviewTotal - reviews.length}件の口コミは、無料登録で読めます</p>
                <p className="mt-1 text-[11px] leading-5 text-gray-900/80">登録なしで読めるのは、新しい口コミ3件までです。</p>
                <div className="mt-3 flex flex-wrap justify-center gap-2">
                  <Link rel="nofollow" href={variant === "kuchikomi" ? `${KUCHIKOMI_REGISTER}&next=${encodeURIComponent(selfPath)}` : `/register?type=pt&utm_source=kuchikomi&utm_medium=web&utm_campaign=hospital-page&next=${encodeURIComponent(`${selfPath}?tab=reviews`)}`} className="rounded-full bg-white px-4 py-2 text-xs font-bold text-gray-900">無料で登録する</Link>
                  <Link rel="nofollow" href={variant === "kuchikomi" ? `/kuchikomi/login?next=${encodeURIComponent(selfPath)}` : `/login?next=${encodeURIComponent(`${selfPath}?tab=reviews`)}`} className="rounded-full border border-gray-900/30 px-4 py-2 text-xs font-semibold text-gray-900">ログイン</Link>
                </div>
              </div>
            )}
          </div>
        </section>
        )}

        {tab === "posts" && dataReady && (
          <section className="mt-3 rounded-3xl border border-gray-100 bg-white p-4 sm:mt-5 sm:p-6">
            <h2 className="text-sm font-semibold text-gray-500">施設からの投稿（{orgPosts.length}）</h2>
            <p className="mt-2 text-xs leading-5 text-gray-500">この職場の運営者（運営が確認した施設アカウント）が投稿した、お知らせ・採用情報・写真や動画です。</p>
            {orgPosts.length === 0 ? (
              <p className="mt-4 text-sm text-gray-400">まだ投稿はありません</p>
            ) : (
              <div className="mt-4 space-y-3">
                {orgPosts.map((p) => (
                  <OrgPostCard key={p.id} post={p} showOrg={false} reportable={!!userId} />
                ))}
              </div>
            )}
          </section>
        )}

        {tab === "questions" && dataReady && (
          <HospitalQuestions hospitalId={hospital.id} hospitalName={hospital.name} canUse={isPt || accountType === "student"} loggedIn={!!userId} loginHref={variant === "kuchikomi" ? `/kuchikomi/login?next=${encodeURIComponent(`${selfPath}?tab=questions`)}` : `/login?next=${encodeURIComponent(`${selfPath}?tab=questions`)}`} questions={questions} onChanged={loadQuestions} />
        )}


        {tab === "top" && <AdUnit extra className="mt-5" />}

        {tab === "top" && (
        <section className="mt-3 rounded-3xl border border-gray-100 bg-white p-4 sm:mt-5 sm:p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-gray-500">疾患比率</h2>
            {canEditRatios && !editingRatios && (
              <button
                onClick={openRatioEditor}
                className="text-xs text-gray-400 hover:text-gray-700"
              >
                編集する
              </button>
            )}
          </div>

          {editingRatios ? (
            <div className="mt-4 space-y-2">
              <p className="text-xs text-gray-400">
                各疾患カテゴリのおおよその割合（%）を入力してください
              </p>
              {DISEASE_CATEGORIES.map((category) => (
                <div key={category} className="flex items-center gap-3">
                  <span className="w-20 shrink-0 text-sm text-gray-700">
                    {category}
                  </span>
                  <input
                    type="number"
                    aria-label={`${category}の割合（%）`}
                    min={0}
                    max={100}
                    value={ratioInputs[category] ?? "0"}
                    onChange={(e) =>
                      setRatioInputs((prev) => ({
                        ...prev,
                        [category]: e.target.value,
                      }))
                    }
                    className="w-20 rounded-lg border px-2 py-1 text-sm"
                  />
                  <span className="text-xs text-gray-400">%</span>
                </div>
              ))}

              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => setEditingRatios(false)}
                  className="flex-1 rounded-full border py-2 text-sm text-gray-600"
                >
                  キャンセル
                </button>
                <button
                  onClick={handleSaveRatios}
                  disabled={savingRatios}
                  className="flex-1 rounded-full bg-black py-2 text-sm text-white disabled:opacity-50"
                >
                  {savingRatios ? "保存中…" : "保存する"}
                </button>
              </div>
            </div>
          ) : diseaseRatios.some((r) => r.percentage > 0) ? (
            <div className="mt-4">
              <DiseaseRatioPieChart
                data={diseaseRatios
                  .filter((r) => r.percentage > 0)
                  .map((r) => ({ category: r.category, percentage: r.percentage }))}
              />
            </div>
          ) : (
            <p className="mt-3 text-sm text-gray-400">
              まだ登録されていません{canEditRatios && "（この施設の採用アカウントが入力できます）"}
            </p>
          )}
        </section>
        )}

        {tab === "top" && <AdUnit extra className="mt-5" />}

        {tab === "top" && <IncomeByAgeChart data={incomeByAge} overall={reviewNums?.annual_income} />}

        {tab === "recruit" && (
        <section className="mt-3 rounded-3xl border border-gray-100 bg-white p-4 sm:mt-5 sm:p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-gray-500">採用情報</h2>
            {canEditRatios && !editingRecruitment && (
              <button
                onClick={openRecruitmentEditor}
                className="text-xs text-gray-400 hover:text-gray-700"
              >
                編集する
              </button>
            )}
          </div>

          <HospitalRecruitCard hospitalId={id} canEdit={canEditRatios} ensureCanEdit={ensureCanEdit} />

          {editingRecruitment ? (
            <div className="mt-4 space-y-2">
              <p className="text-xs text-gray-400">
                募集職種・待遇・連絡先など、在籍PTが把握している採用情報を入力してください
              </p>
              <textarea aria-label="例：理学療法士 若干名募集中。詳細は病院HPまたは採用担当まで。"
                value={recruitmentInput}
                onChange={(e) => setRecruitmentInput(e.target.value)}
                rows={5}
                placeholder="例：理学療法士 若干名募集中。詳細は病院HPまたは採用担当まで。"
                className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm outline-none focus:border-gray-400"
              />

              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => setEditingRecruitment(false)}
                  className="flex-1 rounded-full border py-2 text-sm text-gray-600"
                >
                  キャンセル
                </button>
                <button
                  onClick={handleSaveRecruitment}
                  disabled={savingRecruitment}
                  className="flex-1 rounded-full bg-black py-2 text-sm text-white disabled:opacity-50"
                >
                  {savingRecruitment ? "保存中…" : "保存する"}
                </button>
              </div>
            </div>
          ) : hospital.recruitment_info ? (
            <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-gray-700">
              {hospital.recruitment_info}
            </p>
          ) : (
            <p className="mt-3 text-sm text-gray-400">
              まだ登録されていません{canEditRatios && "（この施設の採用アカウントが入力できます）"}
            </p>
          )}
        </section>
        )}

        {tab === "reviews" && (
          <InternshipReviews hospitalId={hospital.id} accountType={accountType} loggedIn={!!userId} />
        )}

          </>
        )}
        {hospital.data_source === "mhlw_opendata" && (
          <p className="mt-6 text-[11px] leading-5 text-gray-400">
            {hospital.data_source_note ?? "出典: 厚生労働省 医療情報ネット オープンデータを加工して作成"}
          </p>
        )}
      </div>
    </main>
  );
}
