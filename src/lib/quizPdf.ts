// 厚生労働省が公開している、理学療法士国家試験の問題・正答のPDF(出典: 厚生労働省ホームページ、公共データ利用規約 PDL1.0)

export type OfficialExam = {
  exam_no: number;
  date: string;
  code: string;
  old?: boolean;
  files?: string[];
  page?: string;
  // 古い回はURLの形がばらばらなので、一覧をそのまま持つ（午前, 午前の別冊, 午後, 午後の別冊, 正答）
  links?: string[];
};

export const OFFICIAL_EXAMS: OfficialExam[] = [
  { exam_no: 61, date: "2026年2月23日", code: "tp260424" },
  { exam_no: 60, date: "2025年2月24日", code: "tp250428" },
  { exam_no: 59, date: "2024年2月18日", code: "tp240424" },
  { exam_no: 58, date: "2023年2月19日", code: "tp230524" },
  { exam_no: 57, date: "2022年2月20日", code: "tp220421" },
  { exam_no: 56, date: "2021年2月21日", code: "tp210416" },
  { exam_no: 55, date: "2020年2月23日", code: "tp200414" },
  { exam_no: 54, date: "2019年2月24日", code: "tp190415" },
  { exam_no: 53, date: "2018年2月25日", code: "tp180511" },
  { exam_no: 52, date: "2017年2月26日", code: "tp170425" },
  { exam_no: 51, date: "2016年2月28日", code: "tp160411-06", old: true },
  { exam_no: 50, date: "2015年2月22日", code: "tp150511-06", old: true },
  { exam_no: 49, date: "2014年2月23日", code: "tp140512-06", files: ["1a", "1b", "1c", "1d", "1e"] },
  { exam_no: 48, date: "2013年2月24日", code: "tp130422", files: ["06a", "06b", "06c", "06d", "06e"], page: "tp130422-06" },
  {
    exam_no: 47, date: "2012年2月26日", code: "tp0420-06", page: "https://www.mhlw.go.jp/topics/2012/04/tp0420-06.html",
    // 厚労省のファイル名は、別冊の am2 が午後、pm2 が午前
    links: ["am1", "pm2", "pm1", "am2", ""].map((n) => `https://www.mhlw.go.jp/topics/2012/04/dl/tp_siken_47_rigaku${n && `_${n}`}.pdf`),
  },
  {
    exam_no: 46, date: "2011年2月27日", code: "tp0414-6", page: "https://www.mhlw.go.jp/topics/2011/04/tp0414-6.html",
    links: ["01", "02", "03", "04", "05"].map((n) => `https://www.mhlw.go.jp/topics/2011/04/dl/tp_siken_46_rigaku_${n}.pdf`),
  },
  {
    exam_no: 45, date: "2010年2月28日", code: "tp0414-6", page: "https://www.mhlw.go.jp/topics/2010/04/tp0414-6.html",
    links: ["01", "02", "03", "04", "05"].map((n) => `https://www.mhlw.go.jp/topics/2010/04/dl/tp_siken_45_rigaku_${n}.pdf`),
  },
  {
    exam_no: 44, date: "2009年3月1日", code: "tp0422-4", page: "https://www.mhlw.go.jp/topics/2009/04/tp0422-4.html",
    // a=午前, b=午前の別冊, c=午後, d=午後の別冊, h=理学療法士の正答（eは作業療法士）
    links: ["a", "b", "c", "d", "h"].map((n) => `https://www.mhlw.go.jp/topics/2009/04/dl/tp0422-4${n}.pdf`),
  },
  {
    exam_no: 43, date: "2008年3月2日", code: "tp0418-7", page: "https://www.mhlw.go.jp/topics/2008/04/tp0418-7.html",
    // a=午前, c=午前の別冊, b=午後, d=午後の別冊, e=理学療法士の正答（hは作業療法士）
    links: ["a", "c", "b", "d", "e"].map((n) => `https://www.mhlw.go.jp/topics/2008/04/dl/tp0418-7${n}.pdf`),
  },
  {
    exam_no: 41, date: "2006年3月5日", code: "tp0419-4", page: "https://www.mhlw.go.jp/topics/2006/04/tp0419-4.html",
    // 午後の別冊はない
    links: ["tp0419-4-1am", "tp0419-4-1am-betu", "tp0419-4pm", "", "tp0419-4-1-kaitou"].map((n) => (n ? `https://www.mhlw.go.jp/topics/2006/04/dl/${n}.pdf` : "")),
  },
  {
    exam_no: 42, date: "2007年3月4日", code: "tp0427-2", page: "https://www.mhlw.go.jp/topics/2007/04/tp0427-2.html",
    // a=午前, c=午前の別冊, b=午後, d=理学療法士の正答（午後の別冊はない。eからは作業療法士）
    links: ["a", "c", "b", "", "d"].map((n) => (n ? `https://www.mhlw.go.jp/topics/2007/04/dl/tp0427-2${n}.pdf` : "")),
  },
];

const BASE = "https://www.mhlw.go.jp/seisakunitsuite/bunya/kenkou_iryou/iryou/topics";

const LABELS = ["午前 問題", "午前 問題（別冊・図）", "午後 問題", "午後 問題（別冊・図）", "正答"];

export function officialPdfs(e: OfficialExam) {
  // 空文字は「その資料はない」（午後の別冊がない回）
  if (e.links) return e.links.flatMap((href, i) => (href ? [{ label: LABELS[i], href }] : []));
  const f = (name: string) => `${BASE}/dl/${e.code}-${name}.pdf`;
  if (e.files) {
    const [a1, a2, b1, b2, ans] = e.files;
    return [
      { label: "午前 問題", href: f(a1) },
      { label: "午前 問題（別冊・図）", href: f(a2) },
      { label: "午後 問題", href: f(b1) },
      { label: "午後 問題（別冊・図）", href: f(b2) },
      { label: "正答", href: f(ans) },
    ];
  }
  if (e.old) {
    return [
      { label: "午前 問題", href: f("1am_01") },
      { label: "午前 問題（別冊・図）", href: f("1am_02") },
      { label: "午後 問題", href: f("1pm_01") },
      { label: "午後 問題（別冊・図）", href: f("1pm_02") },
      { label: "正答", href: f("1seitou") },
    ];
  }
  return [
    { label: "午前 問題", href: f("08a_01") },
    { label: "午前 問題（別冊・図）", href: f("08a_02") },
    { label: "午後 問題", href: f("08b_01") },
    { label: "午後 問題（別冊・図）", href: f("08b_02") },
    { label: "正答", href: f("08seitou") },
  ];
}

export function officialPage(e: OfficialExam) {
  if (e.page) return e.page.startsWith("http") ? e.page : `${BASE}/${e.page}.html`;
  return e.old || e.files ? `${BASE}/${e.code}.html` : `${BASE}/${e.code}-08_09.html`;
}

// 画面に出す出典。厚労省の利用規約（PDL1.0）は、出典とページのURLを求める。AI作成の問題（9000番台）には出さない
export function officialCredit(examNo: number): { title: string; url: string } | null {
  const exam = OFFICIAL_EXAMS.find((e) => e.exam_no === examNo);
  return exam ? { title: `第${examNo}回理学療法士国家試験の問題及び正答`, url: officialPage(exam) } : null;
}
