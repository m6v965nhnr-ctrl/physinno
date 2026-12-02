// 認定の解説ページの一覧（/nintei/guide/…）。条件の中身は qualificationCatalog から出すので、ここには見出しと説明だけを書く
import type { QualificationKind, QualificationMode } from "@/lib/qualificationCatalog";

type Section = {
  id: string;
  title: string;
  intro?: string;
  kind: QualificationKind;
  mode: QualificationMode;
  field?: string; // 条件が分野・区分で変わるとき
  hide?: string[]; // 分野で変わる項目は、表にまとめるので、一覧から外す
  table?: boolean; // 専門作業療法士の分野ごとの表を出す
  fields?: boolean; // 分野・領域の一覧を出す
  noItems?: boolean; // 条件の一覧は出さない（分野の一覧だけの節）
  points?: boolean; // 更新の点数の目安（何をすると何点か）を出す（認定・専門理学療法士）
};

// checked: ページに出す確認日（なければ、OT・STの2026年11月30日）。published・modified: 構造化データと、サイトマップの更新日（なければ 2026-11-30）
export type NinteiGuide = { slug: string; name: string; title: string; h1: string; description: string; lead: string; sections: Section[]; checked?: string; published?: string; modified?: string };
export const GUIDE_DEFAULT = { checked: "2026年11月30日", date: "2026-11-30" };

export const NINTEI_GUIDES: NinteiGuide[] = [
  {
    slug: "certified-ot",
    name: "認定作業療法士",
    title: "認定作業療法士の取り方と更新の条件【2026年11月確認】｜リハ職の資格チェックリスト",
    h1: "認定作業療法士の取り方と、更新の条件",
    description: "認定作業療法士の取得に必要な研修・臨床能力実績と、5年ごとの更新の条件（np）を、日本作業療法士協会の公開資料をもとに一覧にしました。根拠のリンクと確認日つき。",
    lead: "認定作業療法士の「取得」と「更新」に必要な条件を、1ページにまとめました。2026年6月に改定された細則をもとにしています（古い解説書とは、臨床能力実績の組み合わせが違います）。",
    sections: [
      { id: "acquire", title: "認定作業療法士の取得の条件", kind: "ot_certified", mode: "acquire" },
      { id: "renew", title: "認定作業療法士の更新の条件（5年）", kind: "ot_certified", mode: "renew" },
    ],
  },
  {
    slug: "specialist-ot",
    name: "専門作業療法士",
    title: "専門作業療法士の取り方と更新の条件（12分野）【2026年11月確認】｜リハ職の資格チェックリスト",
    h1: "専門作業療法士の12分野と、取得・更新の条件",
    description: "専門作業療法士の12分野と、分野ごとの事例数・事例報告の数、研修・研究・教育の条件、更新の条件を、日本作業療法士協会の公開資料をもとに一覧にしました。分野別の手引きへのリンクつき。",
    lead: "専門作業療法士は、認定作業療法士を取得したあとに目指す資格です。分野で変わる数は表に、共通の条件はその下にまとめました。手外科は条件の組み立てが違います。",
    sections: [
      { id: "fields", title: "12分野と、分野で変わる条件", intro: "手外科は、指定の学会・研修会や臨床の単位など、別の条件があります。協会の資料の中で数が食い違うものは「手引きで確認」にしています。", kind: "ot_specialist", mode: "acquire", field: "認知症", hide: ["pre", "basic", "advanced", "research-training", "years", "cases", "paper", "present", "case-report", "edu", "social", "exam"], table: true },
      { id: "acquire", title: "専門作業療法士の取得の条件（手外科以外の共通部分）", intro: "事例の数と事例報告の数は、上の表で確認してください。分野によって、勤務経験や研究の数え方に追加の決まりがあります。", kind: "ot_specialist", mode: "acquire", hide: ["cases", "case-report"] },
      { id: "renew", title: "専門作業療法士の更新の条件（5年）", kind: "ot_specialist", mode: "renew" },
    ],
  },
  {
    slug: "registered-ot",
    name: "登録作業療法士",
    title: "登録作業療法士の条件（2027年4月以降に登録開始）【2026年11月確認】｜リハ職の資格チェックリスト",
    h1: "登録作業療法士の条件と、入会した年度による違い",
    description: "2027年4月以降に登録が始まる登録作業療法士の条件を、2025年度以降の入会者と2024年度以前の入会者に分けて整理しました。前期研修・後期研修・更新の条件を、協会の公開資料から。",
    lead: "登録作業療法士は、新しい生涯学修制度の資格です。協会に入会した年度で、条件が変わります。登録が始まるのは2027年4月以降です。",
    sections: [
      { id: "new", title: "2025年度以降に入会した人の条件", kind: "ot_registered", mode: "acquire", field: "2025年度以降に入会" },
      { id: "old", title: "2024年度以前に入会した人の条件", kind: "ot_registered", mode: "acquire", field: "2024年度以前に入会" },
      { id: "renew", title: "登録作業療法士の更新の条件（5年）", kind: "ot_registered", mode: "renew" },
    ],
  },
  {
    slug: "certified-st",
    name: "認定言語聴覚士",
    title: "認定言語聴覚士の取り方と更新の条件（6領域）【2026年11月確認】｜リハ職の資格チェックリスト",
    h1: "認定言語聴覚士の取り方と、更新の条件",
    description: "認定言語聴覚士の6領域と、取得・更新の条件、前提になる基礎プログラム・専門プログラム（従来制度）の条件を、日本言語聴覚士協会の公開情報をもとに整理しました。2027年度の新制度の注意つき。",
    lead: "認定言語聴覚士と、その前提になる生涯学習プログラムの条件をまとめました。2027年度から新しいプログラムに完全に移るため、ここに載せているのは、公開されている従来の条件が中心です。",
    sections: [
      { id: "acquire", title: "認定言語聴覚士の取得の条件（6領域）", kind: "st_certified", mode: "acquire", fields: true },
      { id: "renew", title: "認定言語聴覚士の更新の条件（従来の記載）", kind: "st_certified", mode: "renew" },
      { id: "basic", title: "前提①: 基礎プログラムの修了（従来制度）", kind: "st_basic", mode: "acquire" },
      { id: "senmon", title: "前提②: 専門プログラムの修了（従来制度）", kind: "st_senmon", mode: "acquire" },
    ],
  },
  {
    slug: "registered-pt",
    name: "登録理学療法士",
    title: "登録理学療法士の取り方と更新の条件（前期・後期研修と50ポイント）【2026年12月確認】｜リハ職の資格チェックリスト",
    h1: "登録理学療法士の取り方と、更新の条件",
    description: "登録理学療法士の取得（前期研修・後期研修・実地経験）と、5年ごとの更新（50ポイントと更新時研修）の条件を、日本理学療法士協会の公開資料をもとに一覧にしました。根拠のリンクと確認日つき。",
    lead: "登録理学療法士は、日本理学療法士協会の生涯学習制度の最初の資格で、認定理学療法士・専門理学療法士を目指すときの前提になります。取得（前期・後期研修）と、5年ごとの更新の条件を、1ページにまとめました。2029年度に制度の改定が予定されています。",
    checked: "2026年12月2日",
    published: "2026-12-02",
    modified: "2026-12-02",
    sections: [
      { id: "acquire", title: "登録理学療法士の取得の条件（前期・後期研修）", kind: "registered", mode: "acquire" },
      { id: "renew", title: "登録理学療法士の更新の条件（5年）", kind: "registered", mode: "renew" },
    ],
  },
  {
    slug: "specialist-pt",
    name: "専門理学療法士",
    title: "専門理学療法士の取り方と更新の条件（13分野）【2026年12月確認】｜リハ職の資格チェックリスト",
    h1: "専門理学療法士の13分野と、取得・更新の条件",
    description: "専門理学療法士の13分野と、取得（指定研修・学術大会への参加・筆頭発表・原著論文・ポートフォリオ・口頭試問）と、5年ごとの更新（100点と更新時研修）の条件を、日本理学療法士協会の公開資料をもとに一覧にしました。確認日つき。",
    lead: "専門理学療法士は、登録理学療法士を取得したあとに目指す資格で、認定理学療法士と並ぶ資格です。13分野の一覧と、取得・更新の条件を、1ページにまとめました。分野の名称は、協会の「分野・英語表記・定義」の資料のとおりです。",
    checked: "2026年12月2日",
    published: "2026-12-02",
    modified: "2026-12-02",
    sections: [
      { id: "fields", title: "専門理学療法士の13分野", kind: "specialist", mode: "acquire", fields: true, noItems: true },
      { id: "acquire", title: "専門理学療法士の取得の条件", kind: "specialist", mode: "acquire" },
      { id: "renew", title: "専門理学療法士の更新の条件（5年）", kind: "specialist", mode: "renew", points: true },
    ],
  },
];

export const ninteiGuide = (slug: string) => NINTEI_GUIDES.find((g) => g.slug === slug);
