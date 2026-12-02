# Re:light アーキテクチャ

## 全体像
- **フロント/API**: Next.js（App Router）を Vercel にデプロイ。主要画面は Client Component から Supabase を直接呼ぶ。
- **DB/認証/ストレージ**: Supabase（Postgres + RLS）。アクセス制御は RLS が本体。本番は東京リージョンの `relight-tokyo`（2026-10-05に韓国から移行。旧プロジェクトはロールバック用に一時的に残置）。
- **バッチ**: 研修・学会情報の取得（毎日 0:00 JST）。

## 研修・学会情報（News）のデータフロー
```
[PT-OT-ST.NET / 協会 / 士会サイト 47件]
   │  pg_cron (0:00 JST) → pg_net → Edge Function `sync-seminars`（小分けに呼び出し）
   ▼
 public.seminars ◀── Vercel Cron（0時台）→ /api/cron/jpta-seminars, /api/cron/pref-seminars
   │                     └ ingest_seminars(token, rows)  ※Edgeからは接続できないサイト・Googleカレンダー用
   ▼
 検索タブ「News」（PTアカウントのみ・RLSで制限）
```
- 取得ロジックは `supabase/functions/sync-seminars/`（`parsers.ts` は純粋関数、`pref.ts` は依存注入で Edge/Node 共用）。
- 日付は「タイトル → 詳細ページの見出し → 詳細PDF → 公開Googleカレンダー(ICS)」の順に探す。
- Edge Function の再デプロイは、全ファイルをまとめて指定する必要がある（Supabase の仕様）。
- Vercel の環境変数 `CRON_SECRET` が必要（Vercel Cron の認証と `ingest_seminars` のトークンを兼ねる。DBには SHA-256 ハッシュのみ保存）。

## セキュリティ方針
- すべてのテーブルで RLS 有効。`auth.uid()` は `(select auth.uid())` で包む（行ごとの再評価を避ける）。
- 公開プロフィール(`pt_profiles`)は誰でも読めるため、免許番号などの非公開項目は `pt_private`（本人のみ）に分離。
- ストレージは自分のフォルダ（`{user_id}/…`）にのみアップロード可。バケットにサイズ・種類の上限。
- SECURITY DEFINER 関数は内部で権限確認する（`get_admin_*` は admin_users、`ingest_seminars` はトークン）。

## 論文検索とAIモード
- `/api/papers/search` が8サイトを並列に検索して結果を正規化（PubMedはefetchで要旨も取得）。`/api/papers/ai` が検索語の生成と回答生成を担当（`src/lib/server/gemini.ts`、キーはサーバー側のみ）。
- AIは「渡された論文だけ」を根拠に引用番号つきで回答する。質問文は Google に送信されるため、プライバシーポリシーに明記し画面でも注意喚起している。

## 学生アカウント
- `users.account_type` に `student` を追加。RLS で特別扱いするのは `general` だけなので、学生は投稿・コメント・メッセージなどをPTと同じように使える。研修・学会情報(`seminars`)の閲覧も学生に許可。
- 学生の名前は `pt_profiles`(`is_student = true`)に置く。`anon` からは読めず、PT検索・病院の在籍PT一覧にも出さない。`is_student` はトリガー(`pt_profiles_set_student`)で `users.account_type` から決まる。
- 養成校名・卒業予定年・国試日は `student_profiles`(本人のみ)。卒業予定年の翌年4月1日(日本時間)に、`graduate_students()` が `pt` に切り替える。毎日0:10の cron と、ログイン時の `sync_my_account_type()` の両方で動く。切り替え後も学生時代の記録(トラッカー・学習ログ)は残る。
- トラッカー `student_items`、学習ログ `study_logs`、実習先の口コミ `internship_reviews`、質問 `student_questions` / 回答 `student_answers` はいずれも RLS で本人のみ。他人の分は、投稿者を返さない RPC(`get_internship_reviews`, `list_student_questions` など)経由でのみ読める(PT・学生のみ)。
- 実習レポート支援は `/api/student/report-helper`(Gemini)。構成の点検と検索語の提案だけを行い、代筆はしない。患者情報らしき入力は `privacyCheck` で止める。
- 試験情報: `schools`(学校。学生が名前で登録・候補から選択) → `exam_subjects`(学年×学期の科目。学生が追加) → `exam_notes`(年度・試験の種類・難易度・出題傾向・覚えている出題内容・添付ファイル)。読み書きは `is_school_member()`(同じ学校を登録した学生・卒業生)のみ。投稿者は `list_exam_notes` で返さない。添付は非公開バケット `exam-files`(パスは `学校ID/投稿者ID/…`、同じ学校のメンバーだけ読める)。通報で削除するときは、運営が画面側でファイル本体を先に削除する(`adminRemoveExamNoteFile`)。
- `hospitals.departments / beds_*` は病床の絞り込み用（診療科での絞り込みは、2026-10-15 に廃止）(厚労省オープンデータから別途取り込む。未取り込みの間は絞り込み欄を出さない)。
- 病院の採用の目安: `hospital_recruit`（1病院1行。雇用形態・月給・賞与の月数・年収・週休・年間休日・こだわり・アクセス）。年収 `annual_min/max` は生成列（記載の年収があればそれ、なければ 月給×(12＋賞与の月数)）。書けるのは `can_edit_hospital_data`（「ここで働いています」と答えたPT・登録者）と、Cron（`ingest_hospital_recruit`、シークレット必須）。検索は `hospital_recruit!inner` の埋め込みで絞る（`searchHospitals`）。
- 定期更新（vercel.json）: `/api/cron/hospital-links`（毎日約170件のリンク切れ確認。`website_status=dead` はリンクを出さず、検索へ案内）、`/api/cron/hospital-recruit`（毎日約130件、いちばん長く取っていない病院から。約30日で全病院が1周。公式サイト→採用→理学療法士部門のページ／PDF（unpdf）→別サイトの採用サイト→サイトマップ→サイト内検索（?s=）の順に読む共通部品 `scripts/hospital-scan-core.mjs` を使う。AIは使わない。お金の項目は3〜9月だけ更新、初回のみ時期を問わない。在籍PT・運営者が入れた行は上書きしない）。第三者の求人サイト（ジョブメドレー等）は、規約・著作権の面から、複製して取り込まない（必要ならリンクで案内する）。
- リンク切れの一括確認は `scripts/check-hospital-links.mjs`（読み取りのみ）。
- 採用の目安の一括取り込み（2026-10-15 実施）: `scripts/scan-hospital-recruit.mjs`（共通部品は `scripts/hospital-scan-core.mjs`）（公式サイト→採用→職種ページを、robots.txt を守って、1病院7ページまで読み、「初任給 218,000円」「年間休日120日」「賞与 年間6.2ヶ月」など決まった書き方だけを正規表現で拾う。AIなし。理学療法士の前後の文面だけを給与の根拠にする）→ `scripts/push-hospital-recruit.mjs`（Cronと同じ `ingest_hospital_recruit` へ。トークンは、使い捨てのハッシュを `seminar_ingest_secret` に一時登録して使い、終わったら削除）。手元のスクリプトは、画像だけのPDFを tesseract（日本語。`brew install tesseract tesseract-lang poppler`）で読む（Vercel のCronは、PDFの文字だけ。画像PDFは読めない）。2回目（PDF・別サイトの採用サイト・サイトマップ・理学療法士/リハビリ部門のページへの追跡を追加。PDFは pdftotext、求人サイトのドメインは読まない）まで実施。結果: 4,636病院を読み、年収が分かる病院は約1,060、アクセスは約1,900、週休は約1,040、年間休日は約830、こだわりは約2,600。人が入れた行（`source_name` が `病院の採用ページ` 以外）は、自動の取り込みが上書きしない。
- ジョブメドレーは、利用規約（/rule/）が「ロボット等のツールを利用して情報を機械的に取得すること」を禁止しているため、取り込まない。
- 病院の口コミ（`hospital_reviews`）に、任意の数字の欄（雇用形態・年収・月の残業・年間休日・女性の働きやすさ）。平均は3件以上そろった項目だけ画面に出す。

## 投稿の公開範囲・匿名投稿・勤務先を隠す設定
- `posts` に `visibility`(public / followers / private)、`title_public`(題名だけ全員に見せる)、`is_anonymous`(匿名)、`target_level`(all / student / newcomer / junior / mid / veteran)を追加。`is_public` は古い画面との互換のため残し、トリガー `posts_sync_visibility` が `visibility` と食い違わないように保つ。匿名にできるのは `visibility = 'public'` の投稿だけ(CHECK 制約)。
- 読み取りは、すべてサーバー側の関数を通す。`posts` / `comments` を直接読めるのは本人だけ(RLS)。
  - `list_posts(author, types, before, limit, level, id)`: 公開範囲の外の人には、題名だけ公開の投稿は題名だけ(`restricted = true`、本文・添付・コメント数は空)、それ以外は返さない。匿名の投稿は、本人以外には `user_id` を返さず、作者の投稿一覧(`p_author`)にも出さない。いいね数・コメント数はその場で数える。ログインしていない人(anon)も呼べる(公開の投稿だけ)。
  - `list_comments(post_ids)`: 読める投稿のコメントだけ。匿名の投稿で、作者が書いたコメントは `user_id` を外す(`by_author = true`)。
  - `notify_post_author(post, type)`: いいね・コメントの通知。匿名の投稿でも画面が作者を知らなくてよいように、宛先(投稿者)はサーバーが決める。
  - `can_read_post(post)`: コメント・いいねの作成と、いいねの読み取りの RLS が使う。
- 学術の一覧は `/posts`(症例・論文・院内症例発表・学会発表・研修)。読む人のレベルは、プロフィールの経験年数(`levelOfReader`: 1〜3年=新人、4〜7=若手、8〜15=中堅、16〜=ベテラン、学生=学生)から決め、最初はそのレベルで絞る。絞り込みは、そのレベル向けと「どのレベルでも」の投稿。
- 勤務先を隠す: `pt_profiles.hide_workplace`。true のとき、トリガー `pt_profiles_hide_workplace` が、`workplace / hospital_id / department / workplace_size` を `pt_private.hidden_*`(本人だけが読める)へ移し、公開のプロフィールの値を null にする。false に戻すと、元の値を `pt_profiles` に戻す。画面側で隠すのではなく、値そのものを公開用の表に置かない。編集画面と自分のマイページは、`pt_private` から読んで本人にだけ表示する。
- マイグレーションは、`20261010_posts_privacy.sql`(加えるだけ) → 新しい画面を公開 → `20261010_posts_privacy_lockdown.sql`(直接の読み取りを絞る) の順に適用した。
- (解決済み 2026-10-13) `notifications` の INSERT ポリシーを、宛先・種類を縛る形に変更した。

## 通報・削除申請
- `reports` に通報を保存(クライアントは `target_type / target_id / reason / detail` の列だけ書ける。状態・対応メモは運営のみ)。
- 運営は `/admin` の「通報・削除申請」で、`admin_list_reports` / `admin_resolve_report`(どちらも admin_users のみ実行可)を使って確認・削除・クローズする。投稿を削除するときはコメント・いいね・通知も一緒に消す。

## メール通知
- コメント・フォロー(`notifications` への INSERT)とメッセージ(`messages` への INSERT)のトリガーが `queue_email()` を呼び、`pg_net` で Vercel の `/api/notify-email` に依頼を送る。
- 依頼には本文を含めない(宛先・種類・相手の名前のみ)。同じ種類は10分に1通まで、`users.email_notifications` がオフの人には送らない。
- `/api/notify-email` は `x-notify-secret`(= `NOTIFY_WEBHOOK_SECRET` = DBの `app_config.notify_webhook_secret`)が一致したときだけ SMTP(nodemailer)で送る。SMTP 未設定なら 503 で何も送らない。
- 設定の切り替えは `set_my_email_notifications()`(`users` はクライアントから直接更新できないため)。

## 資格更新の目標
- `qualification_targets`: 数え方(`unit` = count / points)・必要数・更新サイクル・数える実績の種類(`count_categories`)。ポイントは実績投稿の `details.cpd_points` を合計する。
- 「あと何回」は、回数の目標なら残り件数、ポイントの目標なら残りポイント ÷ 記録済み実績の平均ポイントで見積もる(`computeQualificationProgress`)。

## 病院ページ
- `hospitals`（厚労省 医療情報ネット オープンデータ 2024-12-01 時点のうちリハビリテーション科のある病院 約5,000件＋ユーザー登録。栃木県は2024-12時点の元データが少なかったため、2025-12-01時点のデータで31件に補った（栃木のみ。他県は2024-12時点のまま。2025-12時点とは、東京385・神奈川209など、数十件ずつ差がある）。API の1回あたり取得上限は1,000件なので、一覧系は `.range()` で分割する（`sitemap.ts` 参照）、`hospital_reviews`（6項目の評価）。
- 口コミの投稿者(`user_id`)はクライアントへ返さない。一覧は `get_hospital_reviews` RPC（`is_mine` のみ返す）、テーブルの直接SELECTは本人分のみ。
- 証明写真は非公開バケット `id-photos`（パスは `pt_private.id_photo_path`）。

## 既知の課題
- Semantic Scholar は1秒1リクエストの制限があり、連続検索で結果が空になることがある。
- Supabase の「漏えいパスワード保護」はダッシュボード側の設定（有料プラン）。

## 過去問ドリル(理学療法士国家試験の一問一答)
- 出典: 厚生労働省が公開している国家試験の問題・正答(公共データ利用規約 PDL1.0。出典表示が条件)。第56〜61回を取り込み済み。
- テーブル: `quiz_units`(単元24) / `quiz_questions`(問題・正答・図のパス) / `quiz_progress`(本人の解答記録・ブックマーク)。どれも画面から直接は読めず、RPC(`quiz_*`)だけを通す。`quiz_can_use()` で学生・PTのみ。正答は `quiz_answer` / `quiz_reveal` を呼んだときだけ返る。
- 画面: `/student/quiz`(単元・回の一覧、出題条件) → `/student/quiz/play`(一問一答、結果、間違い復習)。
- 取り込み: `scripts/quiz/`(`build.py` がPDFから問題JSONと図の画像(webp)を作る → `classify.py` か手作業で単元を付ける → JSONを一時的に `public/` に置いてデプロイ → DBの `net.http_get` で取得して INSERT → JSONを削除)。図は `public/quiz/<回>/` に置く。
- 採点: 欄ごとに「正解として認める組」を持つ(`answers` = `[[2],[3]]` のように、どちらでも正解)。空欄は採点除外(`excluded`)で、出題しない。
- 通報: `reports.target_type = 'quiz_question'`。運営の「削除」を押しても問題は消えず、対応済みになる(問題の修正は運営が直接行う)。
- 模擬試験: `/student/quiz/mock?exam=61&session=am`。1回分の午前または午後(採点除外を除く約100問)を、本番と同じ160分で解く。途中経過はこの端末の localStorage に保存し、最後に RPC `quiz_grade` でまとめて採点(答えた問題は `quiz_progress` にも反映、結果は `quiz_mock_attempts`)。問題の取得は `quiz_exam_questions`(正答は返さない)。
- PDF・印刷: 一覧の「PDF・印刷」タブに、厚生労働省の公式PDF(問題・別冊・正答)へのリンク(`src/lib/quizPdf.ts`)と、解説つきの印刷用ページ `/student/quiz/print`(RPC `quiz_print_exam`)がある。印刷用ページは、ブラウザの印刷から「PDFに保存」で、PDFにできる。
- 外部の解説: `quiz_questions.ref_url` に、明日へブログの該当ページ(5問ごと)のURLを入れ、答え合わせ画面にリンクを出す。文章の転載はしない。
- 先生用のクラスと課題(`supabase/migrations/20261009_quiz_classes.sql`): PTアカウントが `/student/quiz/teacher` で申請(`quiz_teacher_requests`) → 運営が `/admin` で承認(`quiz_teachers`)。先生は `quiz_classes`(6文字の参加コード)を作り、`quiz_assignments`(単元・回・難易度で、問題をランダムに選んで固定)を配る。学生は `/student/quiz/classes` でコードを入れて参加(`quiz_class_members`)し、`/student/quiz/play?assignment=<id>` で解く。課題の解答は `quiz_assignment_answers` に最初の1回だけ記録(通常のドリルの記録 `quiz_progress` にも反映)。先生に見えるのは、いまクラスにいる学生の、配った課題の結果(名前・正誤)だけ(`/student/quiz/teacher/assignment?id=`)。学生はいつでも退出でき、退出すると先生の画面から消える。難易度は `quiz_progress` の全ユーザーの正答率から自動(5人以上が解いた問題だけ。80%以上=かんたん、50〜80%=ふつう、50%未満=むずかしい)。テーブルはすべてクライアントから直接は読み書きできず、SECURITY DEFINER の関数だけで操作する。
- 間違えた問題の解き直し(2026-10-14): `quiz_progress.last_correct is false` の問題だけを出す `mode=wrong`(単元・回で絞れる。ホームの「間違えた問題を復習」、一覧の「前回間違えた問題」)。正解すると `last_correct` が true になり、対象から外れる。0問のときは、一覧に案内の文、`/student/quiz/play` に「いまありません」の画面を出す。
- 学習の連続日数(20261101_quiz_streak.sql): `quiz_study_days`(user_id, 日本時間の日。本人も直接は読めない)。`quiz_progress` の解答が増えたときのトリガー(`quiz_note_study_day`)が記録する(ブックマークの切り替えでは増えない。通常・模擬試験・課題のどれでも)。RPC `quiz_streak()` が連続日数と今日解いたかを返し、今日まだなら昨日までの連続を返す。表示は `StreakBadge`(学生ホームの一問一答と、一覧の見出し。1日以上のときだけ)。導入前の日は復元できないため、既存ユーザーは最後に解いた日だけ補った。退会は auth.users への CASCADE で消える。

- **記録の分離と復習（2026-12-02、20270106・20270107）**: 解いた記録は3つ。①`quiz_progress`＝全体（どこで解いても入る。一番上の数字・連続日数・先生の画面・ランキングが読む）、②`quiz_progress_scope`＝科目（`unit`）・回（`exam`）の％と棒、③`quiz_review_queue`＝復習の入れ物（一度でも間違えた問題。**復習の中で正解したときだけ消える**）。`quiz_answer(p_question, p_choice, p_scope)` の `p_scope` は、画面の指定から `src/lib/quizScope.ts` の `answerScope` が決める（科目→`unit`、回→`exam`、復習（`mode=wrong`）→`review`、課題・キーワード・範囲なしは `null`）。`quiz_list_questions` の `p_mode='auto'`（おまかせ）は、その範囲の記録で 間違い→未回答→正解済み の順に出す。模擬試験の採点（`quiz_grade`）は、全体の記録と復習の入れ物だけ。今までの記録は、科目に引き継いだ（回は0から）。これらの関数を作り直すときは、`quiz_progress_scope` / `quiz_review_queue` と `p_scope` を落とさないこと。

## 臨床アイデア（2026-10-08〜）
- 場所: `/pts` の「臨床アイデア」タブ（PT・学生のみ）と `/ideas`。`/ideas` は `PT_ONLY_PATH_PREFIXES` に入れてあり、一般アカウントは開けない。
- 疾患の中身（診療報酬の区分 → 疾患 → 評価・編集部のアイデア・注意・参考資料）は、**コードに持つ**（`src/content/ideas/*.ts`。型は `types.ts`、区分は `categories.ts`）。PTの確認・修正は、ファイルの差分で行う。現在: 運動器・呼吸器・脳血管疾患等（神経系）・廃用症候群の各5疾患。心大血管・がん・障害児（者）・難病は「準備中」の枠だけ。
- PTの投稿は DB: `clinical_ideas`（疾患 slug にひも付く。投稿できるのは `pt` のみ、読めるのは `pt`・`student`）と `clinical_idea_reactions`（like/save/practiced）。表は **自分の行だけ**直接読める。他人の投稿は RPC `list_clinical_ideas`（匿名の投稿は、`author_id`・名前・資格・経験を返さない）、件数は `clinical_idea_counts`、反応は `toggle_idea_reaction`。1日20件まで（トリガー）。通報の対象 `clinical_idea` を追加済み（`admin_list_reports` / `admin_resolve_report`）。
- AIに相談: `POST /api/ideas/suggest`（Gemini）。入力は選択式・数値のみ（`src/lib/ideasAi.ts` の一覧にない値は、サーバーで拒否）。入力は保存しない。根拠は、疾患の編集部まとめ＋PTの投稿（人気順5件。ユーザーのトークンで RPC を呼ぶ）。出力は「検討できる選択肢」と、各選択肢の論文検索の語。1人あたり1時間10回（メモリ上の簡易制限）。`/privacy` の外部送信の表に記載済み。
- 論文検索への連携: `/pts?mode=papers&q=…`（`PaperSearch` が `?q=` を読んで検索する）。

## ゲスト閲覧と、トップページ（2026-10-08〜）
- ログインなしで見られるページ: `isPublicGuestPath`（`src/lib/account.ts`）。`/home`・`/home/pt-search`・`/posts`・`/ideas`・`/ideas/[slug]`、ほかに `/guest`（立場の選択）・`/guest/student`（学生の入口）。ログイン中の人は、これまでどおり AuthGuard の確認（初回プロフィール登録・一般アカウントの制限）を通る。操作（投稿・いいね・コメント・保存・AI・メッセージ）は、画面側で登録を案内する（`GuestBanner` / `useIsGuest`）。
- 立場（PT／学生）: `src/lib/guestRole.ts`（localStorage。サーバーには送らない）。未選択のゲストが `/home` を開くと `/guest` へ。下部ナビは、立場ごとに変わる（`BottomNavWrapper`）。
- トップページ（`src/app/page.tsx`）: ヘッダーに「中を見てみる」を常に残し、その下を、タブ（はじめに・できること・学生のみなさんへ・はじめ方・よくある質問。`LpTabs`）で切り替える。全タブの内容は HTML に含める（検索エンジン用）。アプリの画面の見本は、コードで描いた（`src/components/lp/Mocks.tsx`）。
- トップページの入口（2026-10-14〜）: `/?utm_source=…&utm_campaign=…` で、最初に開くタブと、最後のボタンの行き先（`/register?type=`）を変える（`src/lib/lpEntrance.ts` の `pickLpEntrance`、サーバー側で `searchParams` から決める＝ちらつきなし。そのため `/` は動的ページ）。対応: campaign が `quiz-*`/`kokushi-*`/`exam-*`/`student-*`、または source=`tiktok` → 「学生のみなさんへ」＋学生登録／campaign が `memo-*`/`tips-*`/`paper-*`/`ai-*`/`clinical-*`/`evidence-*`/`hospital-*`、または source=`x` → 「できること」／それ以外（UTMなし・`profile` など）→ 「はじめに」。campaign が source より優先。`#faq` などのハッシュがあればそちらが優先。タブは、そのあと自由に切り替えられる。確認は `scripts/e2e.mjs`。
- アイコン→プロフィール: `ProfileLink`（`nested` は、リンクの中に置くとき用）。`/pts/[id]` は、プロフィール id でも user_id でも開ける（`src/lib/profileId.ts`）。
- 色: 主要なボタン・バナーは、明るいブランドのグラデーション＋濃いティールの文字（`--relight-gradient-bright` / `--on-brand`）。白文字を載せたい濃い面は `--relight-gradient-strong`。

## 学生ホームと、先輩に質問の表示（2026-10-08）
- 国試の日は、入力させない。卒業予定年から、2月23日ごろを目安として自動で計算する（`estimatedExamDate`。`computeCountdown` は、保存済みの `national_exam_date` を使わない）。設定画面は、保存のたびに `national_exam_date` を null にする。
- 学生ホーム（`/student`）: 一番上に「一問一答ドリル」（`QuizHero`：解いた数・正答率、今日の10問、間違えた問題の復習）、その下に今週の学習。PTの最新の投稿（`StudentHomePosts`）も出す。学生も、PTの公開投稿を読める（`list_posts` は、アカウントの種類で制限していない）。
- PTのホーム（`/home`）: 学生からの質問（`HomeQuestionsStrip`。回答のないものを先に、3件）を、投稿の一覧の上に出す。質問は、学生が「匿名／名前を出す」を選ぶ（`student_questions.is_anonymous`。匿名の質問は、`list_student_questions` が投稿者を返さない）。


## 共通部品と安全網（2026-10-13）
- 画面: `src/app/error.tsx` / `global-error.tsx` / `not-found.tsx` / `loading.tsx`。読み込み中・空・失敗は `src/components/states.tsx`。
- 確認ダイアログは `askConfirm()`（`ConfirmHost` が layout に1つ）。通知は `notify()`（`Toaster`）。ブラウザ標準の `confirm()` / `alert()` は使わない。
- 検索（論文・病院・PT）の見た目は `src/lib/ui.ts` に共通化。
- マイページの「今日やること」は `TodayTodos`、PTホームの「はじめの1歩」は `FirstStepCard`（端末の localStorage で進み具合を覚える。`src/lib/firstSteps.ts`）。
- ゲストが登録・ログインしたあと、見ていた画面へ戻す: `?next=`（`src/lib/returnTo.ts`。サイト内のパスだけ許可）。プロフィール入力が終わったあとに戻る。
- DB: 外部キーの索引を追加（20261021_fk_indexes）。`notifications` の INSERT は、follow / endorsement（実際の関係がある場合のみ）と、自分宛ての group 系だけ（20261021_notifications_insert_policy）。いいね・コメント・回答・卒業の通知は SECURITY DEFINER 経由。
- 自動テスト: `npm run e2e`（Playwright。インストール済みの Chrome を使う）。公開ページの確認。ログイン後は、環境変数でテスト用アカウントを渡したときだけ。
- 病院ページ(`/hospitals/[id]`)に、Hospital の構造化データ(JSON-LD)をサーバー側で出力。

## 登録を増やす仕組み（2026-10-13）
- 登録直後: 学生は、設定が終わったら最初の10問へ（`/student/settings` → quiz play）。PTは、ホームの「はじめの3歩」（論文を探す→保存→いいね。`FirstStepCard`、端末に進み具合を保存）。
- LINEで送る: `LineShareButton`（招待カード・過去問の結果画面）。
- しばらく使っていない人へのお知らせ: `users.last_seen_at`（1日1回、`touchLastSeen`）。DBの `queue_inactive_reminders`（pg_cron 毎日10:00 JST）が、3週間使っていない人へ1通（60日に1通まで、1回50人まで、全体と種類別（reminder）のスイッチを尊重）。メール本文は `/api/notify-email` の `reminder`。
- 養成校ページ: `/schools`、`/schools/[slug]`（大学。`src/content/schools/pt-universities.ts`。第61回・大学新卒。出典: 旺文社 教育情報センター（厚生労働省発表資料に基づく）。取り出しは `scripts/schools/extract-obunsha.mjs`）。専門学校・短大は、公表資料が確認できていないため、なし。
- SNS: 2026-10-29に、別プロジェクト `~/Projects/relight-sns` へ分離（アプリ本体のセッション・リポジトリとは別）。スケジュールタスク `relight-sns-daily-post`（毎日12:30）・`relight-sns-weekly-plan`（毎週日曜20:00）・`relight-tiktok-extend`（毎晩19:10）は、そちら側の `scripts/sns/` を使う。登録・SNSの数字の分析は、必要なときにこちらのSupabase（quiz_questionsなど）・`admin_signup_sources` を参照する。

## ブロック機能（2026-10-14〜）
- `user_blocks`（ブロックする人→される人。本人にだけ見える）。追加・解除は RPC の `block_user` / `unblock_user`（フォロー関係も外す）、一覧は `list_my_blocks`。
- ブロックした人の内容を除く仕組み: 画面から直接読む表（posts・comments・messages・group_messages・hospital_reviews・internship_reviews・student_questions/answers・clinical_ideas・training_methods・exam_notes）に、restrictive な select ポリシー `hide_blocked_*`（`is_blocked_by_me(user_id)`）。security definer の一覧関数（`list_posts_v2`・`list_comments`・`get_hospital_reviews`・`get_internship_reviews`・`list_student_questions/answers`・`get_student_question`・`list_clinical_ideas`・`list_training_methods`）には、同じ条件を where に入れてある。**新しい「他人の内容」を返す関数を作るときは、`not public.is_blocked_by_me(...)` を入れること。**
- ブロックされた側は、会話の作成・メッセージ送信が、ポリシーで拒否される（`private.blocks_me`。`private` スキーマ＝API に公開されないので、ブロックされたことは相手に分からない）。
- 画面: `ReportButton` に `authorId` を渡すと「通報・ブロック」になる。プロフィールは `BlockUserButton`、解除は `/mypage/blocked`。匿名で投稿者が分からない内容（口コミ・試験メモ・クイズ問題）は、通報のみ。

## Events（研修・学会）の主催・学会フィルター（2026-10-15〜）
- 団体の一覧は `src/lib/seminarOrgs.ts`（18分野・約190団体。公式サイトのURLがあるものは約100）。イベントは `orgCodeOf()` で団体に振り分ける（取得元 `org-<code>` → 主催者名・別名 → 題名 → どれにも当たらなければ「民間・その他」）。振り分けは画面側で行い、DBに列は持たない。
- 画面: `SeminarOrgFilter`（分野ごとの開閉・分野ごとの一括チェック・団体名の検索・件数）。何も選ばなければ、すべて表示。
- 取り込み: `/api/cron/org-seminars`（毎日。団体を4つに分け、1日に1/4。士会用の汎用スクレイパー `syncPrefSite` を、`candidateToOrgSeminar` で流用。`isUsableOrgEvent` で、録画・更新通知・日付の取り違えを除く）。最初の一括は `scripts/sync-org-seminars.mts`（ローカルで実行し、一時トークンで `ingest_seminars` へ）。
- SNSは利用規約上、自動では集めない。
- 小さな勉強会: `/api/cron/community-seminars`（毎日）。こくちーず（検索結果ページ。robots.txt で許可）と Doorkeeper（公開API）から、理学療法・リハビリに関わる題名のものだけ拾う（`src/lib/server/communityEvents.ts`）。最初の一括は `scripts/sync-community-seminars.mts`。Peatix・connpass は、機械的なアクセスを許可していない（403・API鍵が必要）ので使わない。
- 主催・学会の絞り込みには、公式サイトがなく、載っている研修もない団体は、出さない（`SeminarOrgFilter`）。

## 学生の「勉強」とホームのかんたん投稿（2026-10-15〜）
- 学生の下のメニューは「マイページ・検索・勉強・メッセージ・ホーム」（投稿のボタンは外し、投稿はホームの上の `HomeComposer` から。写真・症例などは「くわしく書く」から `/posts/create`）。PTの下のメニューは、これまでどおり。
- 勉強は `/study`（`StudyHub`）。マイページ（`/student`）とは切り離した、独立の機能（マイページには、入口のカードだけ）。やめる・戻るは、マイページではなく `/study`。
- 一問一答の画面（`/student/quiz/play`）: 科目・回・復習は、最後の問題まで続く（`n=0`）。「今日の10問」だけ10問。正誤の右に「次の問題へ」。結果の画面の「間違えた問題」に、保存（ブックマーク）ボタンと、タップでその問題（正答・解説つき）に戻る動き。
- 勉強（`/study`）は、旧「過去問ドリル」（`/student/quiz`、今は `/study` へ転送）と1つにした: 今日の10問・進み具合・近道（復習・保存・全範囲・模擬試験）・出題の設定（問題・順番・数。科目／回／全範囲／キーワードから始めるとき使う）・科目／回／模擬試験／PDF・キーワード・大学内ランキング（学生）・クラスの課題。
- iPhoneで、キーボードを閉じたあと、画面の下に固定した下のメニューが、キーボードがあったときの位置のまま戻らない不具合（2026-10-15 に報告）: 入力中は下のメニューを隠し、閉じたあとに、画面を1pxだけ動かして位置を計算し直す（`BottomNavWrapper`）。
- 下のメニューは、`position: fixed` をやめて、`position: sticky; bottom: 0`（ページの最後に、画面の下へ貼りつく）にした（2026-10-15）。iPhoneのホーム画面アプリで、スクロールすると、固定のメニューが画面の中ほどへ浮いてしまったため（画面録画で確認）。`body` は縦に並べる箱（`flex-col`・`min-h-dvh`）、本文は `flex-1`。メニューを「画面の下に固定」するものは、sticky を使う。
- 下のメニューの位置合わせ（`BottomNavWrapper`）: 見えている範囲（visualViewport）の下と、メニューの下がずれたら、そのずれだけ transform で戻す（ずれがなければ何もしない）。URLに `?navdebug=1` を付けると、スクロールの量・見えている範囲・メニューの位置が、画面の左上に出る（原因の調査用）。
- マイページ（学生）の「今日の学習」（`StudyCalendarCard`）: 今日解いた問題の数・連続日数と、やった日に色がつくカレンダー。日ごとの問題数は `quiz_study_days.solved`、カレンダーは RPC `quiz_study_calendar`（問題を解いた日と、学習ログの日）。

## セキュリティの見直し（2026-10-15 反映）
- DB（本番に適用済み）: reviews の user_id を読めなくする（読むのは `list_pt_reviews` / `list_my_reviews`）／portfolio-files を非公開（署名つきURL）／anon の書き込み・TRUNCATE などの権限を外す／users・pt_private・admin_users・メッセージ類の anon SELECT を外す／id-photos は画像のみ・8MBまで／資格の目標（qualification_targets）はログイン中だけ読める／使っていない `pts` 表は誰も読めない／免許番号は書き込まれても空にする／トリガー用関数 `pt_profiles_hide_workplace` は直接呼べない。マイグレーション: `20261106_security_hardening.sql`・`20261116_security_extra.sql`。
- アプリ: Next.js を 16.4.1 に更新（重大な既知の脆弱性を解消。`npm audit` は0件）／セキュリティヘッダー（HSTS・X-Content-Type-Options・X-Frame-Options・Referrer-Policy・Permissions-Policy・CSP の frame-ancestors など。`next.config.ts`）／AI機能の利用回数の確認が失敗したときは、使わせない（以前は、通していた）。
- 確認: `npm run security`（匿名で他人の情報が読めない・書けない）を、変更のたびに実行する。
- ダッシュボードでしかできないもの（運営の作業）: Authentication → Policies の「Leaked password protection」をオン（プランによっては使えない）、バックアップ（PITR）とAuthのレート制限の確認。

## HPの安全性の説明（Supabase / Vercel）
- `src/app/page.tsx` の `INFRA` と安全性の帯に、使っている基盤（Supabase=DB・認証・保管庫、東京／Vercel=配信）と、各社が公表する認証（SOC 2 Type 2・ISO 27001）を記載。
- 「各社の公式発表による」「Re:light自身の取得ではない」と明記。バックアップ・PITR等、プランに依存して未確認のことは書かない。
- 認証の内容は変わりうるので、見直すときは各社のセキュリティページで再確認する。

## 先生のクラス状況（2026-10-16・入口は2026-10-30に整理）
- 中身は `ClassDashboardView`（`src/components/teacher/ClassDashboardView.tsx`）と RPC `quiz_class_dashboard(p_class)`（20261117）。学生ごと（提出した課題数・期限切れの未提出・正答率・最後に解いた日。要フォロー順）、単元ごとの正答率、正答率の低い問題（2人以上が解いた分の下位10問）、課題ごとの提出状況、学生ごとのCSV保存。
- 見える範囲は、これまでと同じ（いまクラスにいる学生の、配った課題の結果だけ）。学生の通常のドリルの記録は見えない。別の先生・学生は呼べない（`quiz_is_teacher()`＋クラスの持ち主を確認。ロールバックするDOブロックで、他の先生は not found、学生は teacher only になることを確認）。
- 入口は `/student/quiz/teacher/analysis?class=`（分析タブ）のみ。専用ページ `/student/quiz/teacher/class?id=` はどこからもリンクされていなかった（重複した入口）ため、2026-10-30に削除した（先生アカウントの画面整理の一環）。

## 先生向けの入口 `/teachers`（2026-10-16）
- HP（`src/app/page.tsx`）の、学生の項の下の帯・ヘッダー（md以上）・フッターから `/teachers`（大学・専門学校の先生向けの紹介ページ。ログイン不要。`AuthGuard` の `publicPaths`、下のメニューなし、サイトマップに追加）へ。
- ページの内容は、実際にある機能だけ（クラス・課題・クラスの状況）。「先生は理学療法士アカウントで登録 → `/student/quiz/teacher` で申請 → 運営が承認」。解説がAI作成で監修なしであることも書く。
- 文末1〜2文字だけの折り返しは、`text-balance` と `inline-block` のかたまりで防ぐ。

## 先生のアカウント `account_type = 'teacher'`（2026-10-16〜）
- 入口: `/teachers` → `/register?type=teacher`（種類の選択なし。名前・所属（必須）・担当科目（任意）・メール・パスワード）。PTのプロフィール（`pt_profiles`）は作らない。名前は `users.full_name`。
- 登録時: `handle_new_user`（20261118_teacher_accounts）が、`quiz_teacher_requests` に承認待ちの申請を作る（`school` / `teacher_note` は、サインアップのメタデータ）。運営が `/admin` で承認すると、`quiz_teachers` に入り、クラス・課題を作れる。承認までは、先生の画面に「確認中」と出る。
- 使える画面は、`/student/quiz/teacher` 以下だけ（`isTeacherPath`）。PT向けの画面（`isPtOnlyPath`）に入ると、`AuthGuard` が先生の画面へ戻す。下のメニューは出さない。ログアウト・退会は、先生の画面の上の行。ログイン後・ホーム画面アプリの最初の画面も、先生の画面（`landingPathFor`）。
- DB: `quiz_can_use()` に teacher を含めた（課題を作るときの単元・回の一覧に必要。先生も、問題は試せる）。ランキングは学生だけなので影響なし。既存のPTが先生になる道（`quiz_request_teacher`）も、そのまま使える。
- 注意: 先生を増やしたら、`AdminAnalytics` の種類別の集計（PT・学生・一般）には、まだ入っていない。

## 先生のテスト作成（下書き → 調整 → 公開）（2026-10-16〜、20261119_quiz_test_builder.sql）
- `quiz_assignments.status`（draft / published）を追加。これまでの課題は、すべて published。`quiz_create_assignment` で作ると draft になる。学生が使う3つの関数（`quiz_my_assignments` / `quiz_assignment_questions` / `quiz_assignment_answer`）と `quiz_class_dashboard` は、published だけを扱う。
- 先生用の関数（すべて、`quiz_own_assignment` で「自分のクラスの課題か」を確認）: `quiz_teacher_search_questions`（単元・回・難易度・キーワード。正答は返さない）、`quiz_assignment_preview`（正答・解説つき）、`quiz_set_assignment_questions`（追加・削除・並べ替えをまとめて保存。**誰も解答していない課題だけ**。最大50問）、`quiz_set_assignment_meta`（題名・期限）、`quiz_publish_assignment`、`quiz_duplicate_assignment`（下書きとして複製）、`quiz_delete_assignment`（解答のない課題だけ）、`quiz_assignment_statuses`（一覧の下書き表示用。`quiz_list_assignments` の形は変えていない）。
- 画面: `/student/quiz/teacher/test?id=`（作成・調整・公開・複製・削除）。一覧（`/student/quiz/teacher`）の「テストを作る」→ 下書きができ、この画面へ。クラスのカードに「参加用のURLをコピー」（`/student/quiz/classes?code=XXXXXX`。ログイン済みの学生は、コードが入った状態で開く。未ログインだと、トップへ戻されコードは引き継がれない）。
- 仕様書（教員向け国試対策・学習分析）のうち、実装済みは Phase 1 の一部（作成・調整・保存・複製・URL配信（参加用）・回答・自動採点・結果）。配点・選択肢の入れ替え・問題文の編集・解答の公開時刻・QR・PDF・学生×分野のマトリクス・AI復習テストは、未実装。
- 難易度での絞り込みは、画面から外した（2026-10-16。今後実装予定）。国試本番の問題別の正答率は公表されていない（`リサーチ/2026-10-16_国試の問題ごとの難易度データの有無.md`）。DBの `quiz_pool` の難易度（Re:lightの利用者の正答率）は残してあるが、画面は「指定しない」固定。
- クラスの課題の結果の画面（`/student/quiz/play?assignment=`）: 「間違えた問題」の問題文をタップすると、その場で開き（`ReviewPanel`）、選択肢・自分の選択・正答・解説が見える（正答・解説は、開いたときに `quiz_reveal` で読む）。通常のドリルの結果の画面は、これまでどおり、その問題の画面（正答・解説つき）に戻る。
- 先生の課題の結果（`/student/quiz/teacher/assignment?id=`）: 「学生ごと／問題ごと／分野ごと／学生×分野」を切り替えて見る（20261120_quiz_assignment_matrix.sql の `quiz_assignment_matrix` ＝ 学生×問題の正誤＋問題の分野。呼べるのは、自分のクラスの課題の先生だけ）。問題ごとは、分野で絞り込み・正答率の低い順。分野ごとの「この分野の問題を見る」で問題ごとへ移る。学生×分野は、50%未満に ▼ と赤、80%以上に緑（色だけに頼らず、数字と記号も出す）。分野の名前は `quiz_units`。

## オリジナル問題（AI作成）100問の取り込み（2026-11-20）
- `quiz_questions` に `source='ai_generated'` の100問（`exam_no=9001`・`session='am'`・`no=1〜100`）。AIが作り、別のAIが審査。**人間の教員の確認は未**。`review_sources` に通しID（v4-G?-?／v5-G?-?）と出典を残した。
- `review_status='approved'` は63問（審査で「使える」）。先生のテスト作成の「オリジナル問題」と「AIで問題を作る」に出る。`pending` は37問（要教員確認・要教員判断）。誰にも出ない。教員が確認したら `update … set review_status='approved'` で出す。
- 学生の自習・模擬試験・回別には出ない（`source='official'` で絞る）。先生が課題に入れたときだけ学生に届く。
- 取り込みは、JSONを `public/_tmp/` に置いて公開 → `net.http_get` → `jsonb_to_recordset` で insert → ファイルを削除。元データは `リサーチ/ナレッジ深掘り/分析スキーマ/v5作問/完成/全問題_100.json`（Git管理外）。
- 第2弾（2026-11-24）: 物理療法学・神経系疾患の理学療法・運動療法学・MMT の116問（`exam_no=9002`・`no=1〜116`）。公開（approved）40問・保留（pending）76問。正答位置は、計画の段階で均等に指定した（単一正答は1〜5が各19問）。残り22単元は未着手（元データ `リサーチ/ナレッジ深掘り/分析スキーマ/v6作問/完成/全問題_v6.json`）。
- 第3弾（2026-11-27）: 残り22単元ほか128問（`exam_no=9003`・`no=1〜128`）。公開（approved）54問・保留（pending）74問。承認の条件は、再確認が「そのまま使える」・一意性「一意」・正答の事実「確認」・範囲が「周縁」でないこと。同じ論点の重複3問（ADL2-3・PED2-1・ROM2-3）は保留にした。単元は内容で見直し（POR2-3→義肢装具、REH1-3→外科・救急など）。元データ `リサーチ/ナレッジ深掘り/分析スキーマ/v6作問/完成/全問題_v6_第2弾.json`。オリジナル問題は合計344問（9001〜9003）。
- 軽い直し（2026-11-28）: 保留のうち直しが軽い49問を直し、別担当の確認を通った31問（9003の24問・9002の7問）を直した文で公開にした。現在の件数は公開188・保留156（9001〜9003）。教員向けの確認資料は `リサーチ/2026-11-28_教員確認用_保留のオリジナル問題.md`（9002・9003の保留119問）。
- 未対応: 正答位置の偏り（2と4がやや多い）・先生が自分で問題文を編集する機能。

## 下のメニューを固定する: 本文だけをスクロールさせる（2026-10-16）
- iPhoneのホーム画面アプリで、一番上・一番下まで行ってさらに引っ張ると、画面全体が弾み、下のメニューも本文といっしょに動いてしまっていた（`sticky` / `fixed` / `visualViewport` の補正では、止まらなかった）。
- 対策: 下のメニューを出す画面では、`BottomNavWrapper` が `<html data-shell>` を付ける。`globals.css` の `html[data-shell]` で、画面全体（html・body）はスクロールさせず（高さ100dvh・overflow hidden）、本文（`#main-content`）だけを `overflow-y: auto` でスクロールさせる。メニューは本文の外（flexの下）にあるので、本文が弾んでも動かない。トップ・ログイン・登録・先生の画面・運営は、これまでどおり（data-shellなし）。印刷（`@media print`）では解除する。
- 注意: この画面では `window.scrollTo` / `window.scrollY` が効かない。画面を一番上へ戻すときは `scrollPageToTop()`（`src/lib/scroll.ts`）を使う。スクロール位置を読む処理を足すときも、`#main-content` を見る。

## 先生の画面を、下のメニューで分ける（2026-10-16）
- 先生（`account_type = 'teacher'`、および、先生に承認されたPT）の画面は、下のメニュー5つ: **ホーム**（`/student/quiz/teacher`。状況・下書き・まだ終わっていないテスト・近道）／**テスト**（`/tests`。作成・一覧。テストの作成画面 `/test`・課題の結果 `/assignment` も、このメニューの中）／**分析**（`/analysis`。クラスの状況。クラスは切り替え。`/class?id=` は直接リンク用）／**クラス**（`/classes`。作成・参加コード・URL・閉じる）／**アカウント**（`/account`。名前・状態・ログアウト・退会）。
- 下のメニューは `BottomNavWrapper` の `TEACHER_MENUS`（`/student/quiz/teacher` 以下を開いているとき、または teacher アカウントのとき）。アイコンは `NavIcons`（href をキーにしている）。
- 共通部品: `components/teacher/TeacherPage`（枠・先生の承認の確認＝申請の案内。`gated={false}` で承認の確認なし）／`useTeacherData`（クラスと、全クラスのテスト）／`NewTestForm`／`ClassDashboardView`。

## 権限の分け方とセキュリティ（2026-10-18）
**役割ごとにできること**（強制するのは、すべてDB側。画面で隠すだけにしない）
| 役割 | できること | どこで強制 |
|---|---|---|
| 未ログイン（anon） | 公開の閲覧のみ。書き込み権限は、どの表にも無い。先生用・運営用の関数は、実行できない | 表の権限（書き込みなし）・関数のEXECUTE（anonを外す）。`npm run security`（`scripts/security-check.mjs`）で確認 |
| 一般 | 検索・レビュー。PT・学生の機能と、先生の機能は使えない | `quiz_can_use()`・各RLS |
| 学生 / PT | 自分のデータの読み書き。クラスへの参加（参加コード）・課題を解く。先生の機能は使えない | RLS・`quiz_can_use()` |
| 先生（teacher・または承認されたPT） | 自分のクラスの、テスト作成・配布と、結果（名前・正誤）を見る。通常の学習記録は見えない | `quiz_is_teacher()`（承認済み **かつ 停止されていない**）＋`quiz_own_assignment()`（自分の課題か） |
| 運営（admin_users） | 先生の承認・停止・記録の閲覧・通報の処理 | 各 `admin_*` 関数の先頭で `admin_users` を確認 |
- 先生の個別の停止: `quiz_teachers.suspended`。運営の画面（先生の管理）から、先生ごとに停止・再開。停止すると、先生の関数は、すぐに `teacher only` で拒否される。
- 操作の記録 `quiz_audit_log`（運営だけが読める。20261121）: クラスの作成・閉じる、テストの作成・配布・削除、参加・退出、先生の申請・承認・停止、**結果を見た記録**（クラスの状況・課題の結果・学生×分野。同じ人が同じ画面は30分に1回）。クラスの記録から結果までを、あとから追える。個人の学習内容は書かない（誰が・いつ・何を、だけ）。
- 参加コードの総当たり対策（20261121・20261122）: 間違えたコードを1時間に10回で、止める（`quiz_join_attempts`）。※ 例外（raise）にすると、失敗の記録も取り消されるので、「見つからない」は `{"error":"not_found"}` を返す。
- 書き込みの権限の整理（20261121）: 行のポリシーが無い書き込み（INSERT/UPDATE/DELETE）の権限を、`authenticated` から取り上げた（RLSで拒否されていた操作の、二重の守り）。さらに、**これから作る表は、書き込みの権限が最初から無い**（`alter default privileges`）。新しい表に書き込みをさせるときは、ポリシーと一緒に、`grant insert, update ... to authenticated` を、移行ファイルに明記する（忘れると permission denied になる）。
- 先生のパスワードは、10文字以上（登録の画面）。メールの確認なしで登録できる設定のため、先生は、運営が所属を確認してから承認する。
- 運営の画面でしかできないこと（Supabaseの管理画面）: 漏えいしたパスワードの拒否（Leaked password protection）・メール確認の有効化・認証の回数制限・バックアップの確認。

## 先生: 一問一答の進み具合・選択肢の割合（2026-10-18、20261123相当 `class_progress_and_choice_stats`）
- 分析（`/analysis`）に「テストの結果／一問一答の進み具合」の切り替え。進み具合（`quiz_class_progress` → `ClassProgressView`）は、学生ごとの 解いた数／全問・正答率（解答回数に対する正解）・最後に解いた日・分野ごと。並べ替え: 名前・最近やっていない・進みが少ない・正答率が低い。
- **学生の同意が前提**: `quiz_class_members.share_progress`（既定 false）。クラスに参加するときのチェック（既定オン）で決め、あとから「クラスの課題」の画面で、クラスごとに変えられる（`quiz_set_share_progress`・`quiz_my_class_sharing`）。共有していない学生は、先生には「共有していません」とだけ出て、数字は返らない（DBの関数が、そもそも返さない）。以前に参加した学生は、本人がオンにするまで、非共有のまま。見た記録は `view_progress`（監査）。
- 結果の画面（`/assignment`）の「問題ごと」: 問題をタップすると、その場で、問題文・図・選択肢ごとの「選んだ人の割合（人数）」・正答・解説（`quiz_assignment_choice_stats`＋`quiz_assignment_preview`）。複数選ぶ問題は、合計が100%を超える。

## 学校コードによる一問一答の利用制限（2026-10-18、20261124_school_licensing.sql）
- 目的: 一問一答を、学校単位で導入・契約できるようにする。**設定（`app_settings.quiz_requires_school`）は、既定でオフ**＝いまの利用者の使い方は変わらない。運営が、管理画面「一問一答：学校の契約と学校コード」で、オンにする（オンにすると、学校に所属していない人は、一問一答のRPCが使えなくなる。運営は常に使える。ログインなしの `/kokushi` は、そのまま）。
- テーブル（すべてRLS有効・クライアントに権限なし。関数だけで操作）: `licensed_schools`（学校名・8文字の学校コード・状態 active/suspended・契約の開始/終了・人数の上限・プラン名・メモ）／`school_members`（user_id が主キー＝1人1校。role = student / teacher）／`school_code_attempts`（コードの総当たり対策: 間違いは1時間に10回）。※ 既存の `schools`（試験情報・ランキング用に、学生が選ぶ学校名）とは別。
- 権限の強制（DB）: `quiz_can_use()` ＝ 学生・PT・先生 かつ `quiz_school_gate_ok(uid)`（設定オフ、または、運営、または、契約中の学校の所属）。`quiz_is_teacher()` も同じ条件を足した。契約の「有効」は `school_is_active()`（status が active、かつ 開始日〜終了日（日本時間）の内）。**契約が終わる・停止すると、その学校の所属の人は、すぐに使えなくなる**。
- 先生と学生の分離: 学校コードは、先生・学生で共通。所属の role は、先生のアカウント（または承認済みの先生）なら teacher、それ以外は student。**先生の機能そのもの（クラス・テスト・結果）は、これまでどおり「運営の承認＋自分のクラスだけ」**。学校コードを知っていても、他校の成績は見えない。クラスには、作った先生の学校が付く（`quiz_classes.school_id`）。学校の付いたクラスには、同じ学校の人だけが参加できる（`quiz_join_class` が `other_school` を返す）。
- 画面: `/school`（学校コードを入れる・所属の確認・外れる）。一問一答の画面（勉強・問題・模擬・クラス）は、設定がオンで未所属なら `/school` へ（`useRequireQuizAccess`）。先生の画面は、承認済みでも未所属なら、学校コードの案内。運営: `AdminSchools`（学校の追加・編集・コード再発行・停止/再開・所属の人の一覧と取り外し・設定のオン/オフ）。操作は、すべて `quiz_audit_log` に記録（`school_join` `school_leave` `school_code_rotate` `school_active/suspended` `setting_school_required_on/off`）。
- 将来の拡張: 契約の自動更新・請求は、まだ（`licensed_schools.plan` は名前だけ）。学校の管理者（学校ごとに、教員を管理する人）は、まだ。1人が複数校に所属する場合は、`school_members` の主キーを変える必要がある。

## 論文検索の入口サイト `/paper-search`（2026-10-18。無料の第一段階）
- 目的: 「理学療法 論文検索」などで来る人が、登録なしで、その場で悩みを解決できる入口。既存の `PaperSearch`（8サイト・日英同時・被引用数順）を再利用。同じコードの中に、独立した見た目（`PaperSiteFrame`）で作った。独自ドメインは、あとから割り当てる（`リサーチ/2026-10-18_SEO・集客サイト展開の設計案.md`）。
- ページ: `/paper-search`（検索＋使い方＋8サイト＋FAQ＋JSON-LD）／`/paper-search/topics`（テーマ一覧）／`/paper-search/topics/[slug]`（24テーマ。2026-11-30にOT・ST向けを10件追加。`src/content/paperTopics.ts`。**検索語・関連語・探し方のコツだけ**。治療の効果などの医学的な主張は書かない）。結果は、`PaperSearch` の `initialQuery` で、その場で検索。
- 公開: `isPublicPaperSitePath`（AuthGuard）・下のメニューなし・sitemap・robots。誘導は、フッター・末尾の「Re:lightを無料で使う」（`utm_source=paper-site`）。
- 注意: 検索のAPIは、回数制限・キャッシュあり（`docs/OPERATIONS.md`）。テーマを増やすときは、`paperTopics.ts` に足す。`PAPER_TOPICS_UPDATED` を更新する。

## 単体サイト（リハ職の本音・論文検索・資格チェックリスト）と、OT・STの認定（2026-11-30）
- Re:light の外に出している3サイトの違いは `src/lib/standaloneSites.ts` に集約。登録・ログイン・左上の3本線メニュー（`components/site/SiteMenu`、Re:light のLPと同じ位置）・退会は共通の部品。**単体サイトの中では、Re:light の画面へ移さない**（`isStandalonePath`、`AuthGuard`・`BottomNavWrapper`）。ログインの戻り先も、そのサイトの中だけ。新しいサイトを足すときは、`SITES`・`CROSS_LINKS`・`account.ts` の `PUBLIC_PAPER_SITE_PATH`・sitemap・robots・e2e・LPのメニュー。アクセス集計は、マイページを送らない。
- 「リハ職の論文検索」= `/paper-search`（登録 `/paper-search/register`。学生・そのほかも登録できる）。「リハ職の資格チェックリスト」（旧名: リハ職の認定ナビ。2026-12-02に改名）= `/nintei`（進捗は `/nintei/mypage`。データは Re:light の「実績・資格更新」と同じ）。
- **認定の条件**: PT は `lib/qualificationCatalog.ts`、OT・ST は `lib/qualificationCatalogOtSt.ts`（2026-11-30に公式の資料で確認。根拠と未確認の点は `リサーチ/2026-11-30_…認定制度.md` の2ファイル）。**公式どうしで食い違う数字は載せない。** OT・STは点数を自動で数えず、本人が数を入れる。**2027年4月以降に全部を見直す**（OTは新制度に一本化、STは新プログラムに完全移行。STの従来制度の申請は2026年度末まで）。種類を足すときは、DBの `qualification_targets_kind_check` も直す。テストは `scripts/qualification.test.mts`。
- **研修・発表の記録**: OT・STはアカウントが「一般」で投稿できないため、資格チェックリストは `add_my_achievement`（自分だけに見える実績だけを足すRPC）を使う。「一般」の投稿は、公開や別の種類に変えられない（制限ポリシー `general_posts_stay_private`、`20261227`）。
- 起動の入口 `/start` は、ロゴが弾んで出る画面（最低0.7秒）。アプリ本体の起動画像（`ios/.../Splash`）は、変えるとアプリの作り直しが必要。

## 認定理学療法士ガイド（/certified-pt）
- 登録なしで見られる公開ページ（`isPublicPaperSitePath` に含む。下のナビは出さない）。枠は `PaperSiteFrame` の `site` で差し替え。
- 内容は日本理学療法士協会の公式ページのみが根拠。ページ内に確認日・出典を明記。制度が変わるので、年1回（8月の申請の前）見直す。根拠: `リサーチ/2026-10-18_認定理学療法士ガイドの根拠.md`（Git管理外）。
- 数字（費用・日程・コマ数）を変えるときは、公式の該当ページで確かめてから。確認できなかったもの（合格率・後期研修費用など）は載せない方針。

## 病院の都道府県一覧（/hospital-areas）
- `/hospital-areas`（47都道府県と件数）と `/hospital-areas/[pref]`（市区町村ごとの一覧）。登録なしで見られる公開ページ。1日ごとに再生成（ISR）。
- データは既存の `hospitals`（厚労省オープンデータ由来）のみ。出典（PDL1.0）をページに表示。口コミの中身・評価は一覧に出さない（個別ページで）。
- 栃木県は、国の医療情報ネットへの移行（2024年4月）の影響で、2024-12時点のデータが7件と少なかった。2026-10-18に、2025-12-01時点のオープンデータから、リハビリテーション科のある24件を追加（計31件）。

## チャットの新着取得（ポーリング）
- 1対1（`messages/[id]`）とグループ（`groups/[id]`）は、Supabase Realtime をやめ、`usePolling`（`src/lib/usePolling.ts`）で4秒おきに新着を取りに行く。画面が見えていない間は止まり、戻ると、すぐ1回取る。自分の送信は、すぐ画面に出す。
- 理由: Realtime（Freeは同時接続200）は、購読者ごとに権限の確認があり、人数が増えると重くなるため。代わりに、チャットを開いている人数ぶんの、軽い問い合わせ（索引あり）が増える。
- `getUser()`（40か所）は、そのまま。置き換えるときは、管理画面・アカウント削除は、`getUser()` のままにすること。
- 論文の翻訳（MyMemory）は、同じ文を24時間、メモリに保存（`src/lib/server/mymemory.ts`）。

## ログイン中のユーザーの取得（getLocalUser）
- 画面の出し分け・自分のIDの取得は、`getLocalUser()`（`src/lib/authUser.ts`）で、端末のセッションから読む（Authサーバーへ問い合わせない）。データの保護は、DBの権限（RLS）が行うので、端末のセッションを書き換えても、他人のデータは見えない。
- `supabase.auth.getUser()`（サーバーで本人確認）は、管理画面（`src/app/admin/page.tsx`）とアカウント削除（`src/lib/accountDeletion.ts`）だけに残す。新しい画面で、本人確認が重要な処理を作るときも、`getUser()` を使うこと。

## AI回数の上限（take_ai_quota）
- ユーザーごとの上限は `ai_usage`（日×ユーザー×機能）、全体の1日1,500回は `ai_usage_global`（日ごとの1行のカウンター）。全員の行を毎回合計しない。全体の上限に届いたときは、そのユーザーの分を1つ戻して断る。
- `ai_usage_global` は、利用者から直接読み書きできない（SECURITY DEFINER の関数だけが更新）。マイグレーション: `20261126_ai_quota_global_counter.sql`。

## 職場口コミの単体サイト「リハ職の本音」 `/kuchikomi`（サイト名は2026-11-17に決定。商標はJ-PlatPatの称呼検索で0件。英字表記・区分の絞り込みは未確認。ドメイン rehahonne.jp/.com は空きを確認しただけで、未取得。2026-11-17、20261215_review_gate_kuchikomi.sql・20261216_hospitals_name_trgm.sql）
- アプリとは別のURL（`/kuchikomi`、`/kuchikomi/[id]`）で、検索から来た人向けに口コミを見せる入口サイト。**同じプロジェクト・同じログイン**（別プロジェクトにしてもVercelの無料枠はアカウント単位で分けられず、ログインも共有できないため）。論文検索などと同じ `PaperSiteFrame`（下のメニューなし）で、公開パスは `isPublicPaperSitePath` に `kuchikomi` を追加。
- **ログインなしで読めるのは、各施設の新しい口コミ3件まで**（`FREE_REVIEW_LIMIT`）。DB側で絞る: `get_hospital_reviews` と `get_hospital_review_topics` は、`auth.uid()` が null のとき3件まで（分類コメントも、その3件に付いたものだけ）。4件目以降は、ログインした人だけ。画面は、サーバーで3件を出し、ログイン中なら、全件に入れ替える（`ReviewsSection`）。
- 件数と平均点は、ログインなしでも `get_hospital_review_stats` で返す（検索のスニペット・「あと◯件」の表示用）。`/hospitals/[id]` の layout・件数表示も、これを使う。ゲストの `/hospitals/[id]` にも、4件目以降の登録案内を出す。
- 口コミのある施設の一覧: `list_reviewed_hospitals`（トップ・サイトマップ・同じ県の関連リンク用）。
- **SEO（2026-11-17）**: 「◯◯ 口コミ」で見つけてもらうため、**全施設（約14.6万件）のページを、口コミがなくても検索の対象にする**（noindex にしない）。検索エンジンへの案内（サイトマップ）は、Vercel無料枠の使用量を抑えるため、**段階的に広げる**: 全施設を、種類ごとに4つのサイトマップ（`/kuchikomi/sitemap/0〜3.xml`、合計146,242件、2026-11-17に本番で確認）に分けて案内する。口コミのある施設は0番に入る。1ファイルは5万件までなので、種類を足すときは `app/kuchikomi/sitemap.ts` の `CHUNKS` に足し、数が変わるときは `robots.ts` の一覧も直す。旧 `/kuchikomi/sitemap.xml` は無くなった。（robots.ts に登録済み。1日ごとに再生成）。施設ページは、サーバーでも、構造化データ（Hospital/MedicalClinic/LocalBusiness＋AggregateRating＋Review＋パンくず）・口コミの要約（sr-only）・同じ県の口コミのある施設へのリンクを出す。題名は `title.absolute`（末尾に「Re:light」を付けない）。**注意: 病院は、アプリの `/hospitals/[id]` と内容が近い（どちらも、自分を canonical にしている）。順位の様子を見て、どちらを正にするか決める**。
- 検索エンジンへの登録（Search Console・Bing Webmaster Tools でのサイトマップ送信）は、運営者の操作。
- 投稿できるのは、**PT・作業療法士(OT)・言語聴覚士(ST)**（学生は「実習生の声」）。「口コミを書く」は、**口コミサイトの中で完結する専用の投稿画面** `/kuchikomi/[id]/write`（×で施設ページ `/kuchikomi/[id]` へ戻る。アプリの職場ページには入らない）。入力欄・保存（`upsertHospitalReview`）は、アプリの職場ページの投稿画面と同じ。**フォームの見た目は、`ReviewForm.tsx` と `hospitals/[id]/page.tsx` の2か所にある**（片方を直したらもう片方も）。
- 施設ページ `/kuchikomi/[id]` の見た目は、アプリの職場口コミと同じ（総合評価の星・レーダーチャート・項目ごとのバー・年収などの平均[3件以上の回答だけ。`get_hospital_review_numbers`]・分類のボタンと、その項目の口コミ・口コミのカード・年収の推移）。
- 施設検索（`FacilitySearch`）は、全約14.6万件の名前の部分一致。`hospitals.name` に pg_trgm の索引（`hospitals_name_trgm_idx`）を追加した（無いと、ゲスト用の3秒の制限で失敗した）。
- 対象の読者は、理学療法士・作業療法士・言語聴覚士（OpenWorkのような、検索が主役のLP）。
- **職種（20261217_rehab_profession.sql）**: `users.profession`（'pt'|'ot'|'st'、自己申告）。**OT・STは、account_type='general' のまま職種だけを持つ**（PT向けの機能・RLSは変えない。将来OT・ST向けのアカウントを作るときも、引き継げる）。`/register?from=kuchikomi` で、職種（PT/OT/ST）を選ぶ形になる（PT→account_type='pt'、OT/ST→'general'+profession を、サインアップ時のメタデータで渡し、`handle_new_user` が保存）。すでに「一般」で登録した人は、口コミのページ・`/kuchikomi/write` で、あとから職種を選べる（`set_my_profession`、1回だけ）。
- 口コミを書ける人は、DBで `is_rehab_pro`（PT、または職種がOT/ST）に絞る（`hospital_reviews` のINSERT/UPDATEのRLS）。各口コミには、投稿者の職種を表示する（`get_hospital_review_professions`。氏名などは出さない）。
- **口コミを集める導線**: `/kuchikomi/write`（登録→職種→施設検索→投稿画面。勤務先がプロフィールにあれば1タップ）、サイトのメニューに「口コミを書く」、PTホームの案内（`WorkplaceReviewPrompt`。勤務先が分かれば、その施設の投稿画面へ）、投稿後に「同じ職場の方に共有」（`shareContent`）。未実施: 登録者へのメール依頼、SNSでの呼びかけ、投稿の少ない施設への通知。
- **本音と Re:light の行き来（2026-11-29）**: 本音のヘッダー右端の3本線メニュー（`KuchikomiHeaderActions`。トップ・口コミを書く・ログイン/マイページ・Re:light）。Re:light の紹介ページのメニュー（`LpHeader`）に「リハ職の本音」。それ以外の本音の画面は、アプリへ移さない方針のまま。
- **フッターは短く（2026-11-29）**: `PaperSiteFrame` と `LpFooter` は、上下の余白を詰め、リンクの押せる高さを32pxにそろえる。
- **単体サイトとして完結（2026-11-29）**: アカウントとデータは Re:light と共通で、画面は `/kuchikomi/*` の中で完結する。`register`（職種・名前・メール・パスワード・同意）→`welcome`（リハ職としての経験年数。認証のユーザー情報 `rehab_experience_years` に保存。口コミには表示しない）→施設を探す/元の施設→投稿。`login`・`forgot-password`・`mypage`（自分の口コミ・ログアウト・退会）。ヘッダーは `KuchikomiHeaderActions`。`/register?from=kuchikomi` は転送。施設ページの kuchikomi 版は、アプリへのリンク（PTプロフィール・採用担当）を出さない。パスワード再設定メールの行き先 `/reset-password` と、口コミトップ本文の地域一覧・就活ガイドへのリンクは、Re:light の画面のまま。
- **口コミの入力欄（2026-11-29）**: 入力欄は `components/ReviewFields.tsx` の1か所（アプリの職場ページと本音で共用。必須の確認は `validateReview`）。点数は7項目（`women_friendly` 列を「男女平等」として使う。以前の回答も含める）。各点数の一言は `hospital_review_topics` に `一言:<項目>` で保存。必須: 年齢・年収・月の残業・分類コメント3項目以上（5文字以上）。雇用形態・年間休日は任意。分類「女性の働きやすさ」は「男女平等・育児との両立」に読み替え。編集画面から削除できる。1件ごとの年収は本人にだけ返す（20261219_review_income_private.sql）。
- **項目の追加・比較・ランキング（2026-11-30、20261224_review_items_compare_ranking.sql）**: 共通の項目に「人に紹介できる」(`recommend`)を足して8項目。施設の種類ごとの6項目（`type_scores` jsonb・任意。当初2項目→同日6項目、`20261225_more_type_items.sql`）と、リハ職の数字（`daily_units_band`・`record_timing`・任意）。**種類ごとの項目を足すときは、`src/lib/reviewItems.ts` の `TYPE_ITEMS` と、DBの `review_type_scores_ok` の名前の一覧を両方直す**（施設の分け方も `facilityGroup` と `facility_group` の2か所）。`get_hospital_reviews` の戻り値は変えず、追加分は `get_hospital_review_extras` で読み、`listHospitalReviews` で合わせる。職種別の平均（`get_hospital_scores_by_profession`）と順位（`list_review_ranking`、`/kuchikomi/ranking`）は、**職種を隠した口コミを職種別に入れない**。**年収は職種別・ランキングに出さない**（全体との差から1人の年収が分かるため）。順位は上位10件まで（DBで固定）、3件未満は「参考」と表示。
- **職場への質問の通知（2026-11-30、20261223_workplace_question_notify.sql）**: 質問が投稿されると、その施設に口コミを書いた人（本人・ブロック相手を除く、最大50人）へ、お知らせ(`workplace_question`、actorなし)とメール。新しい口コミ（編集は除く）を書いた人には、答えのない質問（1年以内）があれば知らせる。同じ施設は1日1回、メールは1人1日3通まで。メールは `/api/notify-email` の kind `workplace_question`（件名・本文に職場名と質問者を入れない。行き先 `/kuchikomi/{id}?tab=questions`）。オフは本音のマイページ（`QuestionMailSetting`）か通知設定。質問の読み書きに OT・ST を追加。タブは TOP・口コミ・質問・投稿・採用情報。通知の失敗は投稿を止めない。
- **職種の非公開・守りの強化（2026-11-29、20261222_security_hardening_hide_profession.sql）**: 投稿時に「職種を隠して投稿する」（`hospital_reviews.hide_profession`。非公開の口コミは `get_hospital_review_professions` が職種を返さず 'hidden'）。`hospitals` は画面からの UPDATE 不可、INSERT は画面が使う列だけ（`claimed_by`・`data_source` などは指定不可）。`users` の INSERT 不可。施設の追加は1人1日5件、口コミは新規1日10件。口コミの投稿者・施設は変更不可。`website` に javascript: などは保存不可、画面は `webUrl()` を通す。公開バケットは SVG などを不可。翻訳の窓口は同じIPから毎分20回まで（`lib/server/ipLimit.ts`）。**画面から hospitals を更新する機能を足すときは、RPC（SECURITY DEFINER で権限を確認）を作る。**
- **施設が見つからないとき（2026-11-29）**: 本音の「書く」画面で検索すると `AddFacility`（名前・都道府県・市区町村・種類）が出て、追加してそのまま投稿へ進む。同じ県に同じ名前（空白を無視）があれば追加しない。ログインした人だけ（`createHospital`、アプリの追加と同じ）。検索は空白区切りの言葉をすべて含むもの。0件のときは「会」より後ろの施設名で再検索（`lib/facilityName.ts`）。小林病院（北見市）は公式サイトを確認して手で追加（data_source=official_website）。
- **全体の平均年収（2026-11-29）**: 年収の推移の欄の上に表示（`IncomeByAgeChart`、アプリと本音で共通）。ほかの平均と同じく3件以上（一度2件にしたが、投稿者どうしで相手の年収を計算できるため3件に戻した。20261220→20261221）。
- 2026-11-17時点の口コミは全体で2件（2施設）。口コミが集まるまでは、「書く」への導線がサイトの中心。

## 施設データの取り込み（2026-10-25 に実施した方法）
- 病院以外の「PTが働く施設」を、同じ hospitals 表に取り込んだ（facility_category / facility_type で区別。総数 約14.6万件）。
- 元データ: ①厚労省「介護サービス情報公表システム」オープンデータ（CC BY、年2回更新。老健・特養・介護医療院・デイケア・デイサービス・訪問リハ・訪問看護・有料老人ホーム=90,746件）②医療情報ネット（リハ科のある診療所=9,154件、facility_type「クリニック・診療所」）③WAM NET「障害福祉サービス等情報公表システム」オープンデータ（児発・放デイ・障害者支援施設など=41,002件。規約上、利用したらフォームで一報）。
- 方法は病院と同じ（JSONを public/_tmp/ に公開 → pg_net → insert → 削除）。重複は「名前＋県＋市区町村」の一致で除外し、同じ施設が複数サービスを持つときは 老健→介護医療院→特養→デイケア→訪問リハ→有料→訪看→デイサービス の優先で1件に。
- 出典は data_source='mhlw_opendata' ＋ data_source_note（施設ページに表示）。
- サイトマップと /hospital-areas は「病院・医療機関かつ facility_type が null（=病院）」だけ（5万URL上限・ページの主旨）。
- 市区町村プルダウンは DB関数 hospital_cities（distinct）。検索は facility_category / facility_type で絞り込み。
- 未取り込み: サ高住（公式システムに二次利用の規約が無く、確認できないため見送り）・特定施設でない有料老人ホーム（全国一括データ無し）。

## 病院データの更新手順（2026-10-18 に実施した方法）
- **2026-11-29: 2026年6月1日版で抜けを照合し、病院2,415件・診療所（診療科に「リハビリ」を含む）502件を追加**（病院は診療科で絞らない方針に変更。前回の「リハビリテーション科」絞りが抜けの主な原因）。判断がつかない108件は未追加。閉院・改称は未反映。照合は手元で行い（名前・施設名部分・住所の正規化）、追加は `data_source_note` に「2026年6月1日時点」を付けた（この印でまとめて取り消せる）。**大きな挿入は、14.6万件との突き合わせ（NOT EXISTS）を付けない**: 一時ファイルで「No space left on device」になった（ディスク使用24%でも）。重複は先に除き、件数の確認だけで分割して入れる。
- 元データ: e-Gov「医療情報ネットのオープンデータ」（最新は2025-12-01時点のZIP。`01-1_hospital_facility_info`・`01-2_hospital_speciality_hours`）。条件: 診療科目に「リハビリテーション科」（完全一致）がある病院。規模は、病床数で small(≤49)・medium(50〜300)・large(301〜)。
- 追加の方法: 加工したJSONを、一時的に `public/_tmp/` に置いて公開 → DBの `pg_net`（`net.http_get`）で取得 → 住所（丁目・番地・ハイフンを正規化して一致・前方一致）・県＋名前・同じ市の短い名前で重複を除いて `insert`。取り込み後は、`public/_tmp/` を削除。長い文字列を、手で貼り付けない。
- 2026-10-18: 栃木県24件＋全県277件を追加（2025-12時点）。既存の行は、変更していない（閉院・改称の反映は、していない）。
- 元からある同名・同住所の組（別の市の同名病院、同じ敷地の別病院）は、重複ではない。

## 就活ガイド（/job-hunting）と、ゲストの無料枠
- `/job-hunting`: 就活の流れ・病院を選ぶ10のポイント・病院見学の質問・地方別の病院リンク・コラム。一般的な考え方で、数字・統計は載せていない（載せるときは、出典と確認日を付ける）。学生登録（`type=student`）へ誘導。
- ゲストの無料枠: 論文検索は、登録なしだと24時間に5回まで（`src/lib/freeUsage.ts`。端末のlocalStorageに使った時刻を保存し、最古の記録から24時間で1回ぶん戻る）。登録済みは無制限。端末側の簡易な数え方なので、保存を消すと回数は戻る（外部サイトへの負担は、サーバーのIP別の回数制限で守る）。
- 記事ページ（/certified-pt・/hospital-areas・/job-hunting）には、回数制限を付けない。検索エンジンが読めなくなり、検索流入が失われるため。制限は、検索などの「操作」だけに付ける。
- 認定PT・就活ページの最上部は、Re:lightの管理機能（資格の進捗・就活の記録）への大きな案内。

## 認定PTの分野ページ（/certified-pt/[field]）
- 21分野それぞれのページ（`src/content/certifiedFields.ts` が元データ: 分野名・英語表記・協会の定義・取得者数）。内容は、協会の公式の定義・取得者数（2026-03-31）と、全分野共通の流れ・試験の形式のみ。分野ごとの要件の違いは、確認できていないので載せていない。
- 取得者数・分野の追加や変更は、協会の「各資格の取得状況」と「分野・英語表記・定義」で確かめて、元データを直す（合計は、協会の認定の取得数の合計19,012件と一致）。

## 疾患カード（国試に出る疾患の周辺知識）`/columns/diseases`（2026-11-19〜）
- データ: `src/content/diseases/data/<slug>.json`（1疾患1ファイル）→ `scripts/build-diseases.mjs`（`prebuild`・`npm run verify` で実行。出典のない記述・存在しない出典番号があると、ビルドを止める）→ `generated.ts`。型は `types.ts`。各記述 `{t, s}` の `s` は、その疾患の `sources[].n`。`unverified` / `conflicts` は公開データに入れない。
- 一問一答でタップして読む: `components/student/DiseaseLookup.tsx`（`lib/diseaseMatch.ts` が、問題文・選択肢・解説から、名前・かっこ内の略称・`aliases` を探す。2文字以下は除外、英字の語は前後が英数字のときは一致させない。長い語を優先）。`student/quiz/play` の解説の下に、筋・骨（MuscleLookup）の次に表示。模擬試験と公開の過去問ページには入れていない（公開ページは問題文の情報が無い）。
- ページ: `/columns/diseases`（系統別の一覧）と `/columns/diseases/[slug]`（`components/columns/DiseasePage.tsx`）。`sitemap.ts` に追加。ゲストにも公開（`PUBLIC_COLUMN_PATH`）。
- 作り方（品質のため）: ①`リサーチ/` の疾患洗い出し（問題→疾患の抽出）から、疾患ごとの過去問パケットを作る → ②調査担当が一次資料を読んで作成 → ③別の担当が出典の本文と1項目ずつ照合（ok/weak/wrong/unsupported）→ ④weak は直し、根拠が取れないものは削除 → `review: "ai"`。専門家が確認したら `review: "human"`（ページの注記が変わる）。パイロット8疾患（パーキンソン病・重症筋無力症・多発性硬化症・ギラン・バレー症候群・統合失調症・変形性膝関節症・ダウン症候群・COPD）の照合結果は、ok 283 / weak 90（直した）/ wrong 0 / unsupported 0。
- 注意: 出典が取れない（Cloudflare・reCAPTCHA）サイトは回避しない。数値は本文で確かめたものだけ。公式の正答と最新の資料が食い違うときは、本文には載せず、調査メモ（`conflicts`）に残す。
- 構成（2026-11-23〜・95枚）: クライアントの束に載せるのは索引だけ（`src/content/diseases/index.ts`＝名前・別名。同じ別名を複数のカードが持つ語は、病名そのもののカードだけに残す）。カード本文は、タップしたとき `public/diseases/<slug>.json` を1枚ずつ取得（`DiseaseLookup`）。`generated.ts` はサーバー側のページ・サイトマップ専用で、クライアントから import しない。カードは作成AI＋別AIの照合を経て追加（作業は `リサーチ/疾患カード作業/`、手順書・進捗あり）。未作成は約200単位（主題3問以下が中心）。

## 検査・基準値カード（国試に出る検査・評価法・基準値）`/columns/tests`（2026-11-20〜）
- データ: `src/content/tests/data/<slug>.json`（1検査=1ファイル。行ごとに出典URL必須）→ `scripts/build-tests.mjs`（`prebuild`・`npm run verify`）→ `generated.ts`。現在256カード・1163行（2026-11-25）。国試第49〜61回の検査・評価法・基準のうち、出題のあった項目はほぼ全て、一問一答でカードが出る（2026-11-24時点の実測で約83%→その後、出題1件だけの項目までカード化）。**資料の本文を読んで確認できた値だけ**を載せ、確認できなかった値は書かない。出典が学会・公的資料でない行（教科書・MSDマニュアル・病院資料・論文など）は、行の `note` に出典の種類を書いてある。要約のみ・二次情報のみ・未確認は載せない。
- 一問一答でタップして読む: `components/student/TestLookup.tsx`（`lib/testMatch.ts` が、問題文・選択肢・解説から名前・かっこ内の略称・`aliases` を探す。「BI」が「BIOLOGY」に反応しないよう、英字の語は前後が英数字なら数えない）。疾患カード・筋・骨のタップ表示と同じ並びで、解説の下に出る。
- ページ: `/columns/tests`（一覧）と `/columns/tests/[slug]`（`components/columns/TestPage.tsx`）。`sitemap.ts` に追加。ゲストにも公開（`PUBLIC_COLUMN_PATH` に `tests`）。疾患カードの `tests`（slug の配列）から、関係する検査へリンク。
- 国試の記載と現行の資料が食い違う行は `conflict: true`（画面に違いの注意が出る）。
- 追加の手順: 基準値の表で「確認済み」の行を、`data/<slug>.json` に写す（出典・問題IDつき）→ `npm run verify`。問題IDの形は `52-am-13`。


## Vercel 無料枠（Hobby）の運用（2026-11-24 に上限超過で全体停止→対策）
- 経緯: 2026-11-24、CPU 10h25m/4h・転送18.6GB/10GB・CDNリクエスト170万/100万・デプロイ保管11.9GB/10GB で停止（本番が 402）。原因の本命は、口コミサイト約14.6万ページへのクローラ巡回（11/17にサイトマップで全施設を案内）と、1時間ごとのページ再生成。
- 対策（コード）: ①口コミ施設ページ `kuchikomi/[id]` の再生成を 1週間（`revalidate = 604800`）、一覧は1日 ②SEO分析ボット（Ahrefs・Semrush 等）を `robots.ts` で拒否 ③口コミのサイトマップは、`src/lib/kuchikomiSitemap.ts` の `KUCHIKOMI_SITEMAP_CHUNKS`（現在1）の数だけ案内。使用量に余裕があれば、1つずつ増やす（最大4）。
- 対策（Vercelの画面・本人の操作）: Settings → General の「Deployment Retention」を短く（古いデプロイを自動で消す）。Usage（Fluid Active CPU・Fast Origin Transfer・CDN Requests・Deployment Storage）を、週1回見る。使用量が上限の70%を超えたら、サイトマップの数を戻す・巡回を落とす。
- 注意: iOSアプリは `relight-1wet.vercel.app` を直接開く（`capacitor.config.ts`）ので、ホスティングの引っ越しは、アプリの再審査が要る。

## Vercel 無料枠（Hobby）の上限と、超過を防ぐ工夫（2026-11-24 に超過で停止 → 2026-11-25 に対策）
- **何が起きたか**: 2026-11-24 に、Fluid Active CPU（10h25m／上限4h）・Fast Origin Transfer（18.6GB／10GB）・CDN Requests（1.7M／1M）・Deployment Storage（11.9GB／10GB）が無料枠を超え、本番が全ページ 402（`DEPLOYMENT_DISABLED`）で停止。12/24まで止まる設定（Proにすれば即復旧）。
- **対策（コード）**: ①`/columns/[slug]`（ガイド99本）を、ビルドで作っておく形に（`generateStaticParams`＋`dynamicParams=false`。巡回のたびにサーバーで全記事の本文を読み込んでいた）。②口コミページ `/kuchikomi/[id]` の再生成を、週1回→月1回（`revalidate=2592000`）。③`vercel.json` の `ignoreCommand`（`scripts/vercel-ignore.sh`）で、`docs/`・`*.md` だけの変更ではデプロイを作らない（デプロイの保管容量とビルド回数を減らす。この場合 `deploy:check` は「本番が今のコミット」にならない）。
- **最大の原因の可能性（2026-11-25に発見・修正）**: `/kuchikomi/[id]`・`/hospitals/[id]`（各約14.6万ページ）、`/kokushi/[exam]`・`/kokushi/[exam]/[session]/[no]`、`/facility-areas/[type]`・`/[type]/[pref]` は、`revalidate` を書いていたのに、`generateStaticParams`（空の配列でよい）がなかったため、**キャッシュされず、リクエストのたびにサーバーで組み立てていた**（`Cache-Control: no-store`）。巡回のたびに関数が動いていた。`generateStaticParams(){return []}` を足し、最初のアクセスで作って以後はキャッシュ（`x-nextjs-cache: HIT`、`s-maxage`）を返す形に。**新しい `[id]` のページを足すときは、`revalidate` と `generateStaticParams` を、必ずセットで書く**（`next build` の後に、`.next/prerender-manifest.json` の `dynamicRoutes` に入っているかで確認できる）。
- **定期実行（cron）**: 7本・1日1回・各最大60秒。CPUの主因ではない。
- **疑っているがデータ未確認のもの**: トップ `/` は `searchParams`（UTM）を読むため、毎回サーバーで組み立てる（動的）。14.6万件の口コミ・施設ページへの巡回（検索エンジン・AIボット）。確認は Vercel の Observability（ルート別の Fluid Active CPU・Fast Origin Transfer）で。
- **ダッシュボードでの設定（コードではできない）**: Deployment Retention（古いデプロイを自動削除して、保管容量を減らす）、Firewall の Bot Protection／AIボットの扱い、使用量の通知。
- 数字は、Vercelの画面（Usage）に出た値。上限の定義は変わるので、確認は画面で。


## 臓器・仕組みカード（解剖・生理。2026-11-25〜）
- 一問一答の解説の下の「出てきた臓器・仕組みを確かめる」チップ（`OrganLookup`）と、`/columns/organs`・`/columns/organs/<slug>`。検査カード（`src/content/tests`）と同じ作り。
- データ: `src/content/organs/data/<slug>.json`（記述ごとに出典番号 `s`、https の出典、図 `figures`）→ `scripts/build-organs.mjs`（検証。別のカードと語が完全に重なると止まる）→ `generated.ts`。図は自作SVG（`public/organs/`、色は固定の16進、白背景）。
- 一致判定: `src/lib/organMatch.ts`。1文字の語（胃・肺・橋）は、直前が漢字のとき（右・左・両を除く）は一致しない。`NOT_THIS` に、別のものを指す熟語（前大脳動脈・橋本病など）を登録。チップは最大4枚。
- 作り方: 担当（サブエージェント）が出典の本文を読んでカードと図を作る → **別の担当が出典と図を1つずつ照合して直す** → 公開。出典で確認できない記述は載せない。国試の正答が出典と食い違うときは、「出典の記述」と「国試の正答」を分けて書く。過去問IDは公式のもの（`^\d{2}-(am|pm)-\d{1,3}$`）だけ。DBの `9001-…` は公式でない。
- 作成中のカードが混ざらないよう、`ORGANS_HOLD=slug1,slug2 node scripts/build-organs.mjs` で除外できる。**公開するのは照合済みのカードだけ**（2026-11-25に、照合前の4枚が約10分間出た事故あり）。
- 使えない出典: StatPearls／NCBI Bookshelf（reCAPTCHA）。OpenStax は archive API で本文が取れる。出典の `org` にライセンス表記は書かない。
- 範囲（2026-11-25公開）: 神経・筋生理・呼吸・循環・消化・腎泌尿・内分泌・感覚・生殖・血液免疫・神経生理（反射・痛み・睡眠・記憶）・代謝体温運動・口腔腹膜細胞発生・運動学習・関節の構造の100枚（図143枚）。`related` は本文での言及の多さから機械的に足したもの。

## 広告（アドセンス）と運営者情報（2026-12-02〜）
- 広告枠: `src/components/AdSlot.tsx` を、`layout.tsx` の本文の下に1つ（ログイン・登録・運営の画面を除く）。`src/lib/ads.ts` の `ADS_ENABLED` が false の間（環境変数 `NEXT_PUBLIC_ADSENSE_CLIENT` が未設定）は、何も読み込まず、何も表示しない。
- 広告を始める手順: ① Vercel を Pro にする（Hobby は非商用のみ）② アドセンスに申し込む（ユーザーのGoogleアカウント）③ 承認後、Vercel の環境変数に `NEXT_PUBLIC_ADSENSE_CLIENT`（ca-pub-…）と `NEXT_PUBLIC_ADSENSE_SLOT`（広告ユニット番号）を入れて再デプロイ。`/ads.txt` が自動で出る。プライバシーポリシーの広告の記載（Cookie・外部送信・広告設定の案内）と、運営者情報の広告の説明も、同じスイッチで切り替わる。
- 状況（2026-12-02）: アドセンスに登録済み・サイトの所有権確認は完了（メタタグ `google-adsense-account` を `layout.tsx` の metadata で出す）。`NEXT_PUBLIC_ADSENSE_CLIENT` は設定済み、`NEXT_PUBLIC_ADSENSE_SLOT` は審査の承認後に設定する。広告は、`NO_AD_PATH`（`src/lib/ads.ts`）以外の、検索に公開している画面だけに出す（ログイン後の画面は除く）。審査の確認事項は `リサーチ/2026-12-02_アドセンス審査の動画.md`。
- 運営者情報: `/about`（運営者名はプライバシーポリシーと同じ。フッターから入れる）。
- 病院ページの「同じ地域の病院」: `src/app/hospitals/[id]/NearbyHospitals.tsx`（prefecture+city の索引を使う。ISR のキャッシュは従来どおり）。あわせて「地域の中での位置づけ」（市区町村・都道府県の収録件数と、同じ種類の件数）を、サーバー側の文章で出す。施設ページの見える文章が少ない（約365文字）ことが、審査の「価値の低いコンテンツ」の不安だったための対策。
