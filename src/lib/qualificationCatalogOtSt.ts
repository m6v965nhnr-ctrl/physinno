// 作業療法士（日本作業療法士協会）と言語聴覚士（日本言語聴覚士協会）の、認定の取得・更新の条件。
// 2026年11月30日に、協会の公式ページ・規程・手引きで確認した。根拠の一覧と未確認の点は、
// リサーチ/2026-11-30_作業療法士の生涯学修・認定制度.md ／ 2026-11-30_言語聴覚士の生涯学習・認定制度.md（Git管理外）。
// 公式の資料どうしで食い違う数字は、載せずに「協会の手引きで確認」にしている。どちらも2027年度に制度が変わるので、2027年4月以降に全部を見直す。
// ポイントの種類（np・専門単位など）が、実績の記録のポイントとは違うため、自動では数えない（本人が数を入れる）。
import type { QualificationMode, RequirementSet } from "@/lib/qualificationCatalog";

export type OtStKind = "ot_registered" | "ot_certified" | "ot_specialist" | "st_basic" | "st_senmon" | "st_certified";

export const OT_ST_LABEL: Record<OtStKind, string> = {
  ot_registered: "登録作業療法士",
  ot_certified: "認定作業療法士",
  ot_specialist: "専門作業療法士",
  st_basic: "基礎プログラム修了（従来制度）",
  st_senmon: "専門プログラム修了（従来制度）",
  st_certified: "認定言語聴覚士",
};

const OT_COHORTS = ["2025年度以降に入会", "2024年度以前に入会"] as const;

// 専門作業療法士の分野ごとの、公式の手引き
const OT_DL = "https://www.jaot.or.jp/document/dl";
const OT_FIELD_GUIDE: Record<string, string> = {
  福祉用具: `${OT_DL}/42e8a37368187d81331bd2a06d438b8f/`,
  認知症: `${OT_DL}/26eb82fd91995ffef96709f9d3a54b4b/`,
  手外科: `${OT_DL}/ba5c710cb5409c005a1f92bcd217a455/`,
  特別支援教育: `${OT_DL}/a18d6afbfe876cafeb47229ef723001f/`,
  高次脳機能障害: `${OT_DL}/aca5899888ec3fa7db04444faf63040b/`,
  精神科急性期: `${OT_DL}/e22c6d4c64d56665d77f8147500a85bc/`,
  摂食嚥下: `${OT_DL}/dbc3a1cd216e9b211ff77f7e9ed07c2e/`,
  訪問: `${OT_DL}/a3f75ca9a85f0d8ae421e64201f2047e/`,
  がん: `${OT_DL}/ff993bcb51b3809104b77c5dc283f71f/`,
  就労支援: `${OT_DL}/adbc2f7ba6e1f74853b9dfd795939d05/`,
  脳血管障害: `${OT_DL}/9bc4fe19e1a75fede6adb597a99ab5dc/`,
  運転と地域移動支援: `${OT_DL}/3c9cef7b5216bab5b12b8e521feb7075/`,
};

const ST_FIELDS = ["摂食嚥下障害領域", "失語・高次脳機能障害領域", "言語発達障害領域", "聴覚障害領域", "成人発声発語障害領域", "吃音・小児構音障害領域"] as const;

export function otStFields(kind: OtStKind, mode: QualificationMode): readonly string[] {
  if (kind === "ot_specialist") return Object.keys(OT_FIELD_GUIDE);
  if (kind === "st_certified") return ST_FIELDS;
  if (kind === "ot_registered" && mode === "acquire") return OT_COHORTS;
  return [];
}

// 取得だけで、更新がないもの
export const ACQUIRE_ONLY: OtStKind[] = ["st_basic", "st_senmon"];

const OT_REG = `${OT_DL}/d9f743502d8468962f6f90de8abeab8a/`;
const OT_MOVE = `${OT_DL}/c5e7608a19b4822130206bda9ee60b25/`;
const OT_NINTEI = "http://www.jaot.or.jp/files/syougaikyouiku/ninteiotkiteisaisoku202606.pdf";
const OT_SENMON = `${OT_DL}/9f2c33e25637d843cebb8a94229ac461/`;
const ST_ABOUT = "https://www.japanslht.or.jp/certification/about.html";
const ST_NEW = "https://www.japanslht.or.jp/lifelong-learning/";
const ST_KISO = "https://www.japanslht.or.jp/img/kiso_point.pdf";
const ST_SENMON = "https://www.japanslht.or.jp/img/senmon_point.pdf";

const ST_OLD_NOTE = "これは従来のプログラムです。従来の要件での申請は2026年度末までで、2027年度からは新しいプログラム（ポイントから「単位」に変わります）に完全に移ります。新しいプログラムの単位数は、公開ページに載っていません。協会の会員ページの手引きで確認してください。";

const set = (items: RequirementSet["items"], notes: string[], cycleYears = 5): RequirementSet => ({ items, notes, points: null, cycleYears, checked: "2026年11月30日" });

export function otStRequirements(kind: OtStKind, mode: QualificationMode, field: string | null): RequirementSet {
  const f = field ? `（${field}）` : "";

  if (kind === "ot_registered" && mode === "acquire") {
    const mtdlp = { key: "mtdlp", label: "MTDLP基礎研修を修了する", url: OT_REG };
    const shidou = { key: "shidou", label: "臨床実習指導者講習会を修了する", detail: "厚生労働省指定の講習会。理学療法士作業療法士言語聴覚士養成施設教員等講習会の修了でもよい", url: OT_REG };
    const start = "登録が始まるのは、2027年4月以降です。";
    if (field === OT_COHORTS[1]) {
      return set(
        [
          { key: "member", label: "協会の会員歴が通算5年度以上", url: OT_MOVE },
          { key: "kouki", label: "後期研修を修了する", detail: "新・現職者共通研修、新・現職者選択研修、実地経験。履修の状況に応じた免除があります。前期研修は不要です", url: OT_MOVE },
          mtdlp,
          shidou,
          { key: "points", label: "基礎ポイントを50ポイント以上取得する", count: { total: 50, unit: "ポイント" }, detail: "旧制度で取得した分を引き継げます", url: OT_MOVE },
        ],
        [start, "認定・専門の資格や基礎研修の修了がある人は、読み替えで登録できる場合があります（要件は2027年3月末まで、申請が必要な区分の受付は2027年4月〜2029年3月末）。当てはまる区分は、協会の「移行手続き」のページで確認してください。"],
      );
    }
    return set(
      [
        { key: "member", label: "協会と都道府県士会の両方に入会し、協会の会員歴が通算5年度以上", detail: "入会した月にかかわらず、入会した年度を1年と数えます", url: OT_REG },
        { key: "zenki-e", label: "前期研修のeラーニングを修了する", count: { total: 70, unit: "講座" }, detail: "1講座30分", url: "https://www.jaot.or.jp/tourokuot/zenikikensyu" },
        { key: "zenki-exp", label: "前期研修の実地経験を終える（修了の確認を受ける）", detail: "指導者（修了確認者）の確認を受けます", url: `${OT_DL}/20dc6f40e77b36e2e9f03f2b0d800975/` },
        { key: "zenki-out", label: "前期研修の、施設の外の研鑽に参加する", detail: "施設内に修了確認者がいる場合は、所属する士会の主催・共催の学会や研修会に2回以上。いない場合は、士会の主催・共催2回以上を含めて合計4回以上（基礎ポイントの対象の学会・研修会など）", url: `${OT_DL}/20dc6f40e77b36e2e9f03f2b0d800975/` },
        { key: "kouki", label: "後期研修を修了する", detail: "前期をすべて修了したあと。講義・演習は2027年度以降に開講します（中身は協会の案内で確認）", url: OT_REG },
        mtdlp,
        shidou,
      ],
      [start],
    );
  }

  if (kind === "ot_registered") {
    return set(
      [{ key: "points", label: "5年間で、基礎研修ポイントを50ポイント以上取得する", count: { total: 50, unit: "ポイント" }, url: OT_REG }],
      ["更新の申請の時期と費用は、公開の資料では確認できていません。協会の案内を確認してください。"],
    );
  }

  if (kind === "ot_certified" && mode === "acquire") {
    return set(
      [
        { key: "member", label: "作業療法士の免許、協会の正会員（会員歴が通算5年以上）、都道府県士会の正会員", url: OT_NINTEI },
        { key: "exp", label: "免許を取ったあとの臨床実践の経験が、通算5年以上", url: OT_NINTEI },
        { key: "kiso", label: "生涯教育基礎研修を修了していて、有効期限内", url: OT_NINTEI },
        { key: "kyotsu", label: "取得共通研修を修了し、修了試験に合格する", count: { total: 2, unit: "講座" }, detail: "研究法・管理運営。修士・博士の人は「研究法」の受講と試験が免除です", url: OT_NINTEI },
        { key: "sentaku", label: "取得選択研修を修了し、修了試験に合格する", count: { total: 2, unit: "講座" }, url: OT_NINTEI },
        { key: "shidou", label: "臨床実習指導者講習会を修了する", detail: "免除になる研修があります。細則で確認してください", url: OT_NINTEI },
        {
          key: "jisseki",
          label: "臨床能力実績の要件を3つ満たす",
          count: { total: 3, unit: "つ" },
          detail: "選べるもの: A（臨床実践報告5例で1つ／臨床実践能力試験の合格／MTDLP指導者／他団体・学会などの認定資格。Aから数えられるのは1つだけ）、B（学会発表・論文掲載。筆頭のみ）、C（事例報告登録制度の公開事例）。組み合わせの決まりは、2026年6月改定の細則の表で確認してください（古い解説書の表とは違います）",
          url: OT_NINTEI,
        },
        { key: "apply", label: "認定の申請をする", detail: "会員ポータルから申請。審査料5,000円（返金なし）。申請の締切は年度ごとに変わります", url: "https://www.jaot.or.jp/continuing_education/shinsa/" },
      ],
      ["生涯教育制度は2026年度末までです。2027年度以降に「基礎研修の修了・有効期限内」の条件がどうなるかは、公開の資料では確認できていません。"],
    );
  }

  if (kind === "ot_certified") {
    return set(
      [
        { key: "np-kiso", label: "① 基礎ポイント研修で25np以上", count: { total: 25, unit: "np" }, detail: "1ポイント＝1np", url: OT_NINTEI },
        { key: "np-report", label: "② 実践報告で25np以上", count: { total: 25, unit: "np" }, detail: "1回＝25np。共同執筆は2題で1回。対象の学術誌などは細則で確認", url: OT_NINTEI },
        { key: "np-contrib", label: "③後輩の育成と④社会的貢献を合わせて25np以上", count: { total: 25, unit: "np" }, detail: "1回＝5np（役員・委員、研修会の講師、臨床実習の指導など。数え方は細則で確認）", url: OT_NINTEI },
        { key: "np-total", label: "4つの合計が100np以上", count: { total: 100, unit: "np" }, detail: "上の最低ラインを足した75npだけでは足りません。ここには、4つを合わせた数を入れてください", url: OT_NINTEI },
        { key: "apply", label: "更新の審査を受ける", detail: "資格更新の審査料・登録料は5,000円", url: "https://www.jaot.or.jp/continuing_education/shinsa/" },
      ],
      [
        "更新を3回行うと、次の有効期間は10年になります。有効期間内に満60歳になった人は、以後の更新が不要です。",
        "期限を過ぎたときの扱い（猶予）は、規程と解説書で説明が違います。早めに協会へ確認してください。",
      ],
    );
  }

  if (kind === "ot_specialist" && mode === "acquire") {
    const url = (field && OT_FIELD_GUIDE[field]) || "https://www.jaot.or.jp/ot";
    const pre = { key: "pre", label: "認定作業療法士であること（申請のときと試験のときの両方）", url: OT_SENMON };
    const basic = { key: "basic", label: `専門基礎研修を修了する${f}`, detail: "科目とコマ数は、分野の手引きで確認してください", url };
    const adv = { key: "advanced", label: "専門応用研修を修了する", detail: "受講の条件（基礎研修の修了など）は、分野の手引きで確認してください", url };
    const edu = { key: "edu", label: "教育の実践で5単位以上", count: { total: 5, unit: "単位" }, detail: "配点は分野ごとに違います", url };
    const social = { key: "social", label: "社会貢献の実践で5単位以上", count: { total: 5, unit: "単位" }, detail: "配点は分野ごとに違います", url };
    const exam = { key: "exam", label: "書類審査のあと、資格認定試験に合格し、理事会の承認を受ける", detail: "審査料と日程は、年度ごとの案内で確認してください", url: OT_SENMON };
    const notes = ["分野ごとの細かい条件（指定の学会・雑誌、配点、免除）は、必ず分野の手引きで確認してください。"];

    if (field === "手外科") {
      return set(
        [
          pre,
          { key: "society", label: "指定の学会・研修会で10単位（秋期教育研修会は必須）", count: { total: 10, unit: "単位" }, url },
          basic,
          adv,
          { key: "hand-exam", label: "筆記試験と面接試験に合格する", url },
          { key: "clinical", label: "臨床の実践で20単位", count: { total: 20, unit: "単位" }, detail: "手外科の事例（直近5年の10事例を2回）、手外科の臨床経験5年・10年、指定研修施設の臨床研修で数えます。内訳は手引きで確認", url },
          { key: "paper", label: "研究の実践: 論文・著書で4単位以上", count: { total: 4, unit: "単位" }, url },
          { key: "present", label: "研究の実践: 学会発表で4単位以上", count: { total: 4, unit: "単位" }, detail: "指定の学会で1題以上", url },
          { key: "case-report", label: "事例報告", count: { total: 2, unit: "事例" }, url },
          edu,
          social,
          exam,
        ],
        notes,
      );
    }

    const cases = field === "就労支援" ? 25 : 50;
    const reportCount = field === "認知症" || field === "がん" ? 3 : field === "訪問" ? null : 2;
    return set(
      [
        pre,
        basic,
        adv,
        { key: "research-training", label: "専門研究・開発の研修を修了する（または、同等の方法）", detail: "研究法の研修と論文の作成、大学院の修士・博士など。認められる方法は分野の手引きで確認", url },
        { key: "years", label: field === "精神科急性期" ? "精神障害領域の勤務経験が10年以上（急性期の対応を含む）" : "勤務の経験が10年以上", url },
        { key: "cases", label: `分野の事例を${cases}以上経験する${field === "精神科急性期" ? "（急性期25を含む）" : ""}`, count: { total: cases, unit: "事例" }, url },
        { key: "paper", label: field === "がん" ? "研究の実践: がん関連の学会への所属（必須）と、論文・著書で合わせて4単位以上" : "研究の実践: 論文・著書で4単位以上", count: { total: 4, unit: "単位" }, detail: "数え方の制限がある分野があります", url },
        { key: "present", label: "研究の実践: 学会発表で4単位以上", count: { total: 4, unit: "単位" }, url },
        reportCount === null
          ? { key: "case-report", label: "事例報告を提出する", detail: "必要な数は、手引きの中で2と3の記載があります。協会に確認してください", url }
          : { key: "case-report", label: "事例報告", count: { total: reportCount, unit: "事例" }, url },
        edu,
        social,
        exam,
      ],
      notes,
    );
  }

  if (kind === "ot_specialist") {
    const url = (field && OT_FIELD_GUIDE[field]) || OT_SENMON;
    return set(
      [
        { key: "points", label: "生涯教育基礎研修ポイントを25ポイント以上", count: { total: 25, unit: "ポイント" }, url: OT_SENMON },
        { key: "research", label: "研究の実践で4専門単位以上", count: { total: 4, unit: "単位" }, url },
        { key: "edu", label: "教育と社会貢献で4専門単位以上", count: { total: 4, unit: "単位" }, url },
        { key: "total", label: "研究と、教育・社会貢献を合わせて15専門単位以上", count: { total: 15, unit: "単位" }, detail: "上の2つを合わせた数を入れてください", url: OT_SENMON },
        { key: "apply", label: `更新の申請をする${f}`, detail: "更新の審査料は5,000円。締切は年度ごとに変わります", url: "https://www.jaot.or.jp/continuing_education/shinsa/" },
      ],
      ["複数の分野を持つ場合は、分野ごとにポイントと単位が必要です（使い回しはできません）。", "「各4単位以上」は分野の手引きの記載です（総論には書かれていません）。専門の更新と同時に、認定の更新もできます。"],
    );
  }

  if (kind === "st_basic") {
    return set(
      [
        { key: "member", label: "協会の正会員であること", url: ST_ABOUT },
        { key: "lectures", label: "基礎講座を6講座すべて履修する", count: { total: 6, unit: "講座" }, url: ST_KISO },
        { key: "points", label: "基礎プログラムのポイントを4ポイント取得する", count: { total: 4, unit: "ポイント" }, detail: "論文発表・研究発表・学会や研修会への参加で数えます（点数は協会の表で確認）", url: ST_KISO },
        { key: "case", label: "症例検討会で、症例を検討・発表する", detail: "臨床経験6年目以上の正会員2人以上が指導者として参加するなどの条件があります。学術集会の演題発表の形は認められません", url: ST_ABOUT },
        { key: "apply", label: "修了証の交付を申請する", url: ST_ABOUT },
      ],
      [ST_OLD_NOTE, "2001年3月末の時点で言語聴覚士の免許があった人は、基礎プログラムが免除されます。"],
    );
  }

  if (kind === "st_senmon") {
    return set(
      [
        { key: "pre", label: "基礎プログラムの修了証の交付を申請している（前提）", url: ST_ABOUT },
        { key: "lectures", label: "専門講座を4講座履修する", count: { total: 4, unit: "講座" }, detail: "協会の図とPDFでは4講座です（ページの一部の文字には6と出ます）", url: ST_SENMON },
        { key: "points", label: "専門プログラムのポイントを8ポイント取得する", count: { total: 8, unit: "ポイント" }, detail: "論文・研究発表・参加・出版・職能活動で数えます（点数は協会の表で確認）", url: ST_SENMON },
        { key: "apply", label: "修了証の交付を申請する", url: ST_ABOUT },
      ],
      [ST_OLD_NOTE],
    );
  }

  if (kind === "st_certified" && mode === "acquire") {
    return set(
      [
        { key: "pre", label: "正会員で、臨床経験が満5年を超え、専門プログラムを修了している", url: ST_ABOUT },
        { key: "course", label: `認定言語聴覚士講習会を受講する${f}`, count: { total: 6, unit: "日" }, detail: "2日間×3回（全6日間）。開催される領域は年によって変わります", url: ST_ABOUT },
        { key: "apply", label: "認定に必要な手続きをする", detail: "試験・費用・申請の時期は、公開ページに載っていません。講習会の案内で確認してください", url: ST_ABOUT },
      ],
      ["2027年度から、生涯学習プログラムが新しくなります。移ったあとの条件は、協会の案内で確認してください。"],
    );
  }

  // 認定言語聴覚士の更新
  return set(
    [
      { key: "two-of-three", label: "次の3つのうち、2つを満たす", count: { total: 2, unit: "つ" }, detail: "① 日本言語聴覚学会に2回以上参加（または、同学会に1回と関連学会に1回以上）② 全国規模の学会で、認定の領域の発表をする ③ 認定の領域の社会的貢献活動をする", url: ST_ABOUT },
      { key: "apply", label: "更新の申請をする", detail: "自動では更新されません。更新しないと、認定は取り消されます", url: ST_ABOUT },
    ],
    ["これは従来の更新の条件です。新しいプログラムの図では、更新は「上級講座の受講・活動単位の取得」になっていて、どちらがいつから適用されるかは、公開ページでは確認できていません。申請の前に、必ず協会に確認してください。", `新しいプログラム: ${ST_NEW}`],
  );
}
