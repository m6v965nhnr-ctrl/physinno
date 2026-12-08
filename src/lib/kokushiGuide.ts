// 国試解説ページ（1ページ5問・突き合わせ済み）。内容は src/content/kokushi-guide/<pt|ot|st>/<回>-<am|pm>-<開始>-<終了>.json。
// 突き合わせが済んだ問題（verified）と、確認しきれない点を注記した問題（noted）を公開する。保留（hold）が1問でもあるページは、公開しない。
import fs from "node:fs";
import path from "node:path";

export type Prof = "pt" | "ot" | "st";
export const PROFS: Prof[] = ["pt", "ot", "st"];
export const PROF_LABEL: Record<Prof, string> = { pt: "理学療法士", ot: "作業療法士", st: "言語聴覚士" };
export const SESSION_LABEL = { am: "午前", pm: "午後" } as const;

export type RelatedKnowledge = {
  topic: string;
  note: string;
  reference?: string;
};

export type GuideQuestionData = {
  no: number;
  topic_tags?: string[];
  intro?: string;
  stem: string;
  choices: string[];
  choices_in_image?: boolean;
  figures?: string[];
  answer: number[];
  explanation: { conclusion: string; choices: { n: number; verdict: "○" | "×"; why: string }[]; key_points: string[] };
  trap?: string;
  memory_tip?: string;
  related_knowledge: RelatedKnowledge[];
  sources: { url: string; title: string; kind: string }[];
  excluded?: string; // 公式が採点除外・複数正解などにした問題の説明
  status: "verified" | "noted" | "hold"; // noted = 確認しきれない点があるので、注記（caution）を付けて載せる
  caution?: string;
};

export type GuidePageData = {
  prof: Prof;
  exam: number;
  session: "am" | "pm";
  from: number;
  to: number;
  checked_on: string; // 2026-12-03
  source_url: string; // 厚生労働省の、問題・正答のページ
  questions: GuideQuestionData[];
};

export const guideSlug = (p: Pick<GuidePageData, "exam" | "session" | "from" | "to">) => `${p.exam}-${p.session}-${p.from}-${p.to}`;
export const examYear = (exam: number) => exam + 1965; // 第61回 = 2026年
export const reiwa = (exam: number) => examYear(exam) - 2018;

// 確認用: 開発サーバー（npm run dev）か KOKUSHI_GUIDE_PREVIEW=1 のときだけ、保留を含むページも出す。本番ビルドでは出ない
const PREVIEW = process.env.NODE_ENV === "development" || process.env.KOKUSHI_GUIDE_PREVIEW === "1";
export const isPublishable = (p: GuidePageData) => PREVIEW || (p.questions.length > 0 && p.questions.every((q) => q.status === "verified" || (q.status === "noted" && !!q.caution)));

export function listGuidePages(prof: Prof): GuidePageData[] {
  const dir = path.join(process.cwd(), "src/content/kokushi-guide", prof);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")) as GuidePageData)
    .filter(isPublishable)
    .sort((a, b) => b.exam - a.exam || (a.session === b.session ? a.from - b.from : a.session === "am" ? -1 : 1));
}

export const getGuidePage = (prof: Prof, slug: string) => listGuidePages(prof).find((p) => guideSlug(p) === slug) ?? null;
