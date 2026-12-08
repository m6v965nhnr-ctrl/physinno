import type { Metadata } from "next";
import Link from "next/link";
import LpHeader from "@/components/lp/LpHeader";
import LpStickyCta from "@/components/lp/LpStickyCta";
import { BTN_PRIMARY, BTN_SECONDARY, FaqSection, FinalCta, GuideLinks, H2, LpFooter, PageJsonLd, SECTION_LABEL, SafetySection } from "@/components/lp/LpParts";
import { GUIDES } from "@/content/guides/generated";
import { MockHospital, MockIdeas, MockPaperSearch, MockPost } from "@/components/lp/Mocks";
import Screens from "@/components/lp/Screens";
import { EVIDENCE_LEVELS } from "@/lib/evidence";
import { SITE_NAME } from "@/lib/site";

const TITLE = "理学療法士向けアプリ｜論文検索・認定PTの進捗・研修情報・職場の口コミ";
const DESCRIPTION = "理学療法士のための無料アプリ。論文を8サイトまとめて検索（日本語でOK）、認定・専門理学療法士の更新の進捗、研修・学会の情報、職場の口コミと転職の下調べまで。症例・学会発表は、投稿するだけで実績に。";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  keywords: ["理学療法士", "論文検索", "認定理学療法士", "専門理学療法士", "研修", "学会", "病院 口コミ", "転職", "エビデンスレベル", "症例報告"],
  alternates: { canonical: "/for-pt" },
  openGraph: { title: `${TITLE}｜${SITE_NAME}`, description: DESCRIPTION, url: "/for-pt", images: ["/opengraph-image"] },
};

const PAINS = [
  { icon: "🔎", text: "いい論文を探すのに、サイトを何個も行き来している" },
  { icon: "🏅", text: "認定・専門PTの更新に、あと何が必要か分からない" },
  { icon: "🗓", text: "研修・学会の情報が散らばっていて、探しにくい" },
  { icon: "🏥", text: "転職の前に、職場の給与・休日・雰囲気を知りたい" },
];
const SITES = ["PubMed", "J-STAGE", "CiNii Research", "Semantic Scholar", "Europe PMC", "OpenAlex", "ClinicalTrials.gov", "DOAJ"];

const SMALL_FEATURES = [
  { icon: "🏅", title: "認定・専門の「あと何が要る？」が分かる", body: "登録・認定・専門理学療法士の条件を一覧にしてあるので、更新まであと何点足りないかをすぐ確認できます。" },
  { icon: "🗂", title: "投稿が、そのまま実績になる", body: "症例や学会発表、受けた研修を投稿しておくと、ポートフォリオとして勝手に整理されます。PDFにして履歴書に添えることもできます。" },
  { icon: "🗓", title: "研修・学会の情報を毎日拾ってくる", body: "協会や各士会のサイトに出た研修・学会の情報を、毎日自動で集めています。気になったものは保存しておけます。" },
  { icon: "💼", title: "求人を探す・スカウトを受ける", body: "病院・介護・訪問・企業まで、運営が確認した組織の求人を条件で探せます。プロフィールで受け付けをオンにした人にだけ、組織からスカウトが届きます（いつでも辞退できます）。" },
  { icon: "📖", title: "評価・疾患・制度のガイドは出典つき", body: "TUGやBBSの基準値、疾患別の理学療法、リハビリの制度まで。全部に出典と確認日を書いています。" },
  { icon: "👥", title: "本音で相談できる場所", body: "病院や専門分野ごとに、公開範囲を絞った場をつくれます。一人職場や新人の、相談相手づくりにも使われています。" },
];
const STEPS = [
  { title: "メールアドレスで無料登録", body: "アカウントの種類で「PT（理学療法士）」を選ぶだけ。1分です。" },
  { title: "お名前を入力", body: "プロフィールは、あとから少しずつでOK。" },
  { title: "まずは、読む・探す", body: "気になる論文や研修を探すところから。慣れたら、経験も共有しましょう。" },
];
const FAQS = [
  { q: "病院以外の職場も、探せますか？", a: "はい。勤務先は、病院・介護施設・訪問・小児・スポーツ・教育・企業・行政・産業・独立など、11の分類で登録・検索できます。口コミも、施設ごとに書けます。" },
  { q: "スカウトは、勝手に届きますか？", a: "いいえ。プロフィールの編集で「スカウトを受け付ける」をオンにした方にだけ、運営が承認した組織から届きます。住所・電話・メールアドレスは渡りません。いつでもオフにでき、届いたスカウトは辞退できます。" },
  { q: "求人は、誰でも載せられますか？", a: "組織として登録し、運営の確認を受けた組織だけが、求人を公開できます。内容は、掲載した組織の責任で、応募の前に、直接の確認をおすすめします。" },
  { q: "料金はかかりますか？", a: "理学療法士の方は、登録も基本機能も無料です。" },
  { q: "登録しなくても、中を見られますか？", a: "はい。「ログインなしで、中を見てみる」から理学療法士を選ぶと、ログインなしで、ホーム・論文検索・臨床アイデア・病院情報などの画面を見て触れます。" },
  { q: "口コミは、本当に匿名で投稿できますか？", a: "はい。口コミの投稿はPT（理学療法士）アカウント、またはOT（作業療法士）・ST（言語聴覚士）として登録した方にでき、匿名も選べます。投稿者の情報は、ほかの人には返しません。ただし、権利侵害など法令上必要な場合は、規約に基づき、投稿者の情報を開示することがあります。" },
  { q: "セキュリティは、大丈夫ですか？", a: "データの保管にはSupabase（保存先は東京）、配信にはVercelを使い、どちらもSOC 2 Type 2・ISO 27001に関する認証・準拠を公表している事業者です（各社の発表）。そのうえで、通信の暗号化、本人以外が読めないデータベースの制限、非公開の保管庫、匿名の投稿でも投稿者を返さない仕組み、AI機能の利用回数の上限などを入れ、テストで定期的に点検しています。ただし、どんなサービスでも、絶対に安全とは言い切れません。患者さんが特定される情報は、投稿しないでください。不審な点に気づいたときは、意見箱か「運営へのメッセージ」から、お知らせください。" },
  { q: "研修・学会情報は、どこから集めていますか？", a: "日本理学療法士協会や各都道府県の理学療法士会などが公開している情報をもとに、毎日自動で更新しています。" },
  { q: "AIモードとは何ですか？", a: "普通の文章で質問すると、見つかった論文の内容だけをもとに、引用番号つきで日本語で回答する機能です。質問文は外部のAI事業者（Google）に送信されるため、氏名や患者さんが特定できる情報は入力しないでください。回答は参考情報なので、原文でご確認ください。" },
  { q: "症例を投稿するとき、気をつけることは？", a: "患者さんが特定される情報（氏名・日付・施設名など）は、書かずに投稿してください。公開範囲や匿名も選べます。" },
  { q: "年収や休日で病院を絞れますか？", a: "はい。病院の公式サイトなどで公開されている情報から、順に拡充中です。情報のある病院から、年収・雇用形態・休日・アクセスで絞れます。最新は、各病院の採用ページでご確認ください。" },
];

const LEVELS = EVIDENCE_LEVELS.map((l) => `${l.key} ${l.short}`);
const registerHref = "/register?type=pt";

export default function ForPtPage() {
  return (
    <main className="lp min-h-screen bg-white text-[var(--lp-ink)]">
      <PageJsonLd path="/for-pt" name="理学療法士向けアプリ" description={DESCRIPTION} faqs={FAQS} />
      <LpHeader registerHref={registerHref} />

      <section className="relative overflow-hidden bg-gradient-to-b from-[var(--lp-g100)] via-[var(--lp-g50)] to-white">
        <div className="relative mx-auto max-w-5xl px-6 pb-12 pt-9 md:flex md:items-center md:gap-12 md:pb-16 md:pt-14">
          <div className="md:flex-1">
            <p className={SECTION_LABEL}>FOR PHYSICAL THERAPISTS</p>
            <h1 className="mt-3 font-bold leading-[1.15] tracking-tight text-[var(--lp-g900)]" style={{ fontSize: "clamp(2rem, 9vw, 3.4rem)" }}>
              理学療法士の学びを、
              <br />
              <span className="text-[var(--lp-g700)]">これ1つに。</span>
            </h1>
            <p className="mt-4 text-base font-semibold leading-8 text-[var(--lp-g800)] md:text-lg">論文検索も、資格の管理も、職場の口コミも。ぜんぶ無料です。</p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Link href={registerHref} className={BTN_PRIMARY}>理学療法士として無料ではじめる</Link>
              <Link href="/guest" className={BTN_SECONDARY}>👀 ログインなしで、中を見てみる</Link>
            </div>
          </div>
          <div className="mt-10 hidden md:mt-0 md:block">
            <MockPaperSearch />
          </div>
        </div>
      </section>

      {/* ② 悩み */}
      <section className="bg-white px-6 py-14">
        <div className="mx-auto max-w-5xl">
          <p className={SECTION_LABEL}>PROBLEM</p>
          <h2 className={H2}>こんなこと、ありませんか？</h2>
          <ul className="mt-6 grid gap-3 md:grid-cols-2">
            {PAINS.map((p) => (
              <li key={p.text} className="flex items-center gap-4 rounded-2xl border border-[var(--lp-g100)] bg-[var(--lp-g50)] px-5 py-4 text-[15px] font-medium leading-7 text-gray-800">
                <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-xl shadow-sm">{p.icon}</span>
                {p.text}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ③ できること（1機能1メッセージ。同じ説明は、ほかに出さない） */}
      <section id="features" className="bg-[var(--lp-g50)] px-6 py-16">
        <div className="mx-auto max-w-5xl">
          <p className={SECTION_LABEL}>FEATURES</p>
          <h2 className={H2}>Re:lightで、できること</h2>

          <div className="mt-8 divide-y divide-[var(--lp-g200)] rounded-3xl border border-[var(--lp-g200)] bg-white px-6 shadow-[0_8px_24px_rgba(8,76,91,0.08)] md:px-8">
            {/* 論文 */}
            <details className="group py-6">
              <summary className="flex cursor-pointer list-none items-center gap-2 text-xl font-bold leading-snug text-[var(--lp-g900)]">
                <span className="flex-1">📚 論文を、8サイトまとめて探す</span>
                <span aria-hidden="true" className="text-[var(--lp-g600)] group-open:hidden">＋</span>
                <span aria-hidden="true" className="hidden text-[var(--lp-g600)] group-open:inline">−</span>
              </summary>
              <div className="mt-3">
                <p className="text-sm leading-7 text-gray-700">
                  日本語で検索すれば、自動で英語にも変換して、海外の論文も一緒に探します。見つけた論文は、エビデンスレベルで絞り込め、要約の日本語訳も読めます。普通の文章で質問する「AIモード」では、見つかった論文だけをもとに、引用番号つきで答えます。
                </p>
                <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="対応サイト">
                  {SITES.map((s) => (
                    <li key={s} className="rounded-full border border-[var(--lp-g200)] bg-[var(--lp-g50)] px-3 py-1 text-xs font-medium text-[var(--lp-g800)]">{s}</li>
                  ))}
                </ul>
                <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="エビデンスレベル">
                  {LEVELS.map((l) => (
                    <li key={l} className="rounded-md bg-[var(--lp-g100)] px-2.5 py-1 text-[11px] font-semibold text-[var(--lp-g900)]">{l}</li>
                  ))}
                </ul>
                <Link href="/evidence-levels" className="mt-4 inline-block text-sm font-bold text-[var(--lp-g700)] underline underline-offset-4">
                  エビデンスレベル早見表を見る →
                </Link>
              </div>
            </details>

            {/* 臨床アイデア */}
            <details className="group py-6">
              <summary className="flex cursor-pointer list-none items-center gap-2 text-xl font-bold leading-snug text-[var(--lp-g900)]">
                <span className="flex-1">💡 疾患から、評価とリハビリのアイデアを引く</span>
                <span aria-hidden="true" className="text-[var(--lp-g600)] group-open:hidden">＋</span>
                <span aria-hidden="true" className="hidden text-[var(--lp-g600)] group-open:inline">−</span>
              </summary>
              <div className="mt-3">
                <p className="text-sm leading-7 text-gray-700">
                  診療報酬の区分から疾患を選ぶと、まず見たい評価と、リハビリのアイデアが見られます。自分のアイデアを登録して共有でき、「実践した」の数で、よく使われているものが分かります。AIに相談もできます。
                </p>
                <p className="mt-2 text-[11px] leading-5 text-gray-500">公開されているガイドライン等をもとにした一般的な参考情報です。実際の判断は、医師の指示とご自身の評価に従ってください。</p>
              </div>
            </details>

            {/* 病院 */}
            <details className="group py-6">
              <summary className="flex cursor-pointer list-none items-center gap-2 text-xl font-bold leading-snug text-[var(--lp-g900)]">
                <span className="flex-1">🏥 職場選びに、リアルな情報を</span>
                <span aria-hidden="true" className="text-[var(--lp-g600)] group-open:hidden">＋</span>
                <span aria-hidden="true" className="hidden text-[var(--lp-g600)] group-open:inline">−</span>
              </summary>
              <div className="mt-3 md:flex md:items-center md:gap-8">
                <div className="md:flex-1">
                  <p className="text-sm leading-7 text-gray-700">
                    全国の病院・施設 約14.9万件（病院・クリニック・老健・訪問看護・デイサービスなど）を、地域から探せます。年収・雇用形態・休日・アクセスでの絞り込みと、現役PTによる口コミ（残業・教育体制・女性の働きやすさなど）を、匿名で投稿・閲覧できます。
                  </p>
                  <Link href="/pts?mode=hospitals" className="mt-4 inline-block text-sm font-bold text-[var(--lp-g700)] underline underline-offset-4">
                    病院を探してみる（登録不要）→
                  </Link>
                </div>
                <div className="mt-6 flex justify-center md:mt-0">
                  <MockHospital />
                </div>
              </div>
            </details>

            {/* 小さい機能 */}
            {SMALL_FEATURES.map((f) => (
              <details key={f.title} className="group py-6">
                <summary className="flex cursor-pointer list-none items-center gap-2 text-xl font-bold leading-snug text-[var(--lp-g900)]">
                  <span className="flex-1">{f.icon} {f.title}</span>
                  <span aria-hidden="true" className="text-[var(--lp-g600)] group-open:hidden">＋</span>
                  <span aria-hidden="true" className="hidden text-[var(--lp-g600)] group-open:inline">−</span>
                </summary>
                <p className="mt-3 text-sm leading-7 text-gray-700">{f.body}</p>
              </details>
            ))}
          </div>

          <div className="mt-10 text-center">
            <Link href={registerHref} className={BTN_PRIMARY}>無料ではじめる →</Link>
          </div>
        </div>
      </section>

      {/* ④ こんな画面です／中を見てみる */}
      <section id="inside" className="bg-white px-6 py-16">
        <div className="mx-auto max-w-5xl">
          <p className={SECTION_LABEL}>PREVIEW</p>
          <h2 className={H2}>こんな画面です</h2>
          <p className="mt-2 text-sm leading-7 text-gray-600">登録しなくても、中を見て触れます。気に入ったら、そのまま無料登録へ。</p>
          <div className="mt-8 flex snap-x gap-6 overflow-x-auto pb-4 md:justify-center">
            <div className="snap-center"><MockPost /></div>
            <div className="snap-center"><MockIdeas /></div>
          </div>
          <Screens
            items={[
              { name: "paper-search", w: 600, h: 1043, alt: "論文を探す画面。PubMedやJ-STAGEなどをまとめて検索できる", caption: "論文を、複数のサイトからまとめて検索" },
              { name: "seminars", w: 600, h: 959, alt: "研修・学会情報の検索画面。開催日が近い順に表示される", caption: "研修・学会情報を、開催日が近い順に" },
              { name: "qualification", w: 600, h: 1030, alt: "資格の目標の画面。認定理学療法士の条件と進み具合", caption: "資格の取得・更新の、条件と進み具合" },
              { name: "nintei-top", w: 600, h: 1077, alt: "リハ職の資格チェックリストのトップ画面。PT・OT・STの認定資格を選んで、条件の確認と進み具合の管理ができる", caption: "リハ職の資格チェックリスト。PT・OT・STの認定を、条件ごとに管理" },
              { name: "nintei-guide", w: 600, h: 1077, alt: "認定作業療法士の取得と更新の条件のページ。確認日と、協会の公式ページへのリンクがつく", caption: "条件は、確認日と公式の根拠つき（OT・STも）" },
              { name: "hospital-review-form", w: 600, h: 1040, alt: "病院の職場環境の口コミを投稿する画面。給与や残業などを10点満点で答える", caption: "職場環境の口コミは、匿名でも投稿できます" },
            ]}
            note="画面は開発中のものです。表示は、今後変わることがあります。"
          />
          <div className="mt-6 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
            <Link href="/guest" className={BTN_SECONDARY}>👀 アプリの中を見てみる</Link>
          </div>
        </div>
      </section>

      <GuideLinks
        title="調べものに、すぐ使えるガイド"
        items={[
          { href: "/jobs", label: "理学療法士の求人", body: "病院・介護・訪問・企業まで、都道府県や雇用形態で探せます。" },
          { href: "/columns", label: "評価・疾患・制度のガイド", body: `${GUIDES.length}本。TUG・BBSなどの基準値を、出典と確認日つきで。` },
          { href: "/paper-search", label: "論文検索ガイド", body: "8つの論文サイトの使い分けと、テーマ別の探し方。" },
          { href: "/certified-pt", label: "認定理学療法士ガイド", body: "分野ごとの認定の条件と、更新に必要なことの整理。" },
          { href: "/nintei", label: "リハ職の資格チェックリスト", body: "PT・OT・STの認定資格の条件を並べて、済んだものにチェックして管理。" },
          { href: "/evidence-levels", label: "エビデンスレベル早見表", body: "論文のレベルを、すぐ確かめられる一覧。" },
          { href: "/hospital-areas", label: "病院を都道府県から探す", body: "全国の病院を、地域から。口コミも参考に。" },
        ]}
      />
      <SafetySection registerHref={registerHref} />

      <section className="bg-white px-6 py-16">
        <div className="mx-auto max-w-5xl">
          <p className={SECTION_LABEL}>HOW TO START</p>
          <h2 className={H2}>はじめ方は、3ステップ</h2>
          <ol className="mt-8 grid gap-4 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="relative rounded-2xl border border-[var(--lp-g200)] bg-[var(--lp-g50)] p-6">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-relight-gradient text-sm font-bold">{i + 1}</span>
                <h3 className="mt-3 text-base font-bold text-[var(--lp-g900)]">{s.title}</h3>
                <p className="mt-1 text-sm leading-7 text-gray-700">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <FaqSection faqs={FAQS} />
      <FinalCta registerHref={registerHref} title="理学療法士の学びと経験を、ひとつに。" />
      <LpFooter audience="pt" />
      <LpStickyCta registerHref={registerHref} />
    </main>
  );
}
