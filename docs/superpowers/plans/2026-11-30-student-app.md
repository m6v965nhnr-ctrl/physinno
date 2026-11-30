# 学生版 App Store 公開 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 今の学生アカウントの Re:light を、App Store の審査に出せる状態にする。

**Architecture:** iPhone アプリは Capacitor が公開中の Web を表示する枠なので、変更のほとんどは Web（Next.js）と DB（Supabase）に入れる。アプリの中だけの動きは `isNativeApp()` で分ける。枠そのもの（通知の部品、`Info.plist`）の変更は、最初の提出に含める。

**Tech Stack:** Next.js、Supabase（Postgres・RLS・pg_net）、Capacitor 8、`@capacitor/local-notifications`、playwright-core、`node --test`

**Spec:** `docs/superpowers/specs/2026-11-30-student-app-design.md`

## Global Constraints

- 画面の構成・下メニュー・文字サイズは変えない。足すのは、ボタン・短い文・設定の欄だけ。
- Web 版の登録とログインの画面は変えない（アプリの中だけの変更は `isNativeApp()` で分ける）。
- DB の変更は `supabase/migrations/` のファイルにする。**本番に適用する前に、SQL をユーザーに見せて OK をもらう。** 既存の列・関数は消さない。
- 新しい表は RLS を有効にし、必要な権限だけを同じファイルで `grant` する。`security definer` の関数は `set search_path = ''`、`revoke ... from public, anon` を付ける。
- パスワード・鍵・ユーザーのメールアドレスは、文書・コード・チャットに書かない。
- `src/components/student/OrganLookup.tsx` には別の作業の未コミット変更がある。触らない・コミットしない。
- 各タスクの終わり: `npm run verify` が成功 → 自分が変えたファイルだけをコミット → `main` に push → `npm run deploy:check`（`docs/` や `*.md` だけの push は、デプロイされないのが正しい）。
- コミットの末尾: `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`

### DB の変更の確かめ方（Task 1〜4 で共通）
`execute_sql` で `begin; <移行ファイルの中身> <確認の SQL> rollback;` を実行する。本番には何も残らない（`rollback` するので、`net.http_post` のメールも送られない）。確認の SQL は、`do $$ begin ... assert ... end $$;` で書く。「失敗するのを先に見る」ときは、移行ファイルの中身を入れずに実行する。ユーザーになりすますときは次を使う。

```sql
select set_config('request.jwt.claims', json_build_object('sub', '<auth.users の id>', 'role', 'authenticated')::text, true);
set local role authenticated;
```

id は `select id from auth.users limit 2` で取り、画面や文書には書かない。

## 確認済みで、作業が要らないもの
- 規約: 第5条に誹謗中傷・脅迫・嫌がらせ・差別・公序良俗に反する行為の禁止、第6条に非表示・削除と「通報」の案内がある（2026-11-30に確認）。
- 連絡先（`/contact`）、退会（アプリ内）、ブロック（投稿者が分かる場合）。

## Review Focus

1. 通知の部品が入っていない古いアプリで、新しい Web が開く → 通知の設定欄は出ない。エラーも出ない（Task 7）。
2. 禁止語を含む古い行の、別の列だけを更新する（いいねの数など） → 止めない（Task 3）。
3. 「表示しない」の一覧が読めない、またはログインしていない → 中身はそのまま出る。画面が空にならない（Task 1）。
4. AI の同意を断る → 論文検索の AI モードは入力が消えず、通常の検索は使える。ほかの AI の画面もエラーにならない（Task 5）。
5. 先生が匿名の質問を通報・非表示にする → 投稿者の id や名前が、画面にも通信の中身にも出ない（Task 2）。

---

### Task 1: 「この投稿を表示しない」

匿名の投稿は、投稿者を明かせないので、その1件だけを隠す。通報の画面に、どの投稿にも出るボタンを足す。

**Files:**
- Create: `supabase/migrations/20261228_hidden_items.sql`、`src/lib/hidden.ts`、`src/components/Hideable.tsx`
- Modify: `src/components/ReportButton.tsx`、`src/app/mypage/blocked/page.tsx`、下の一覧の画面

**Interfaces:**
- Produces:
  - 表 `public.user_hidden_items(user_id uuid default auth.uid() → auth.users on delete cascade, target_type text (40文字まで), target_id uuid, created_at timestamptz default now(), 主キー(user_id, target_type, target_id))`。本人の行だけ select / insert / delete。`grant select, delete` と `grant insert (target_type, target_id)` を `authenticated` に。`anon` は全部 revoke。
  - `hideItem(type: ReportTargetType, id: string): Promise<string | null>`（戻り値はエラー文。重複は成功扱い）
  - `unhideAll(): Promise<string | null>`、`countHidden(): Promise<number>`
  - `useIsHidden(type: ReportTargetType, id: string): boolean`（読み込み前・失敗・未ログインは `false`）
  - `<Hideable type={...} id={...}>{children}</Hideable>`（隠す対象なら `null`、それ以外は `children` をそのまま返す。余分な要素を足さない）

- [ ] **Step 1: 確認の SQL を書き、移行ファイルなしで実行して失敗を見る**

```sql
-- ユーザーA(:a)になりすまして
insert into public.user_hidden_items (target_type, target_id) values ('post', '00000000-0000-0000-0000-000000000001');
do $$ begin assert (select count(*) from public.user_hidden_items) = 1; end $$;
-- ユーザーB(:b)に切り替えて
do $$ begin assert (select count(*) from public.user_hidden_items) = 0, 'other user can read'; end $$;
-- reset role のあと
do $$ begin assert not has_table_privilege('anon', 'public.user_hidden_items', 'select'); end $$;
```
Expected: `relation "public.user_hidden_items" does not exist`

- [ ] **Step 2: 移行ファイルを書き、`begin … rollback` で確認が通るのを見る**
- [ ] **Step 3: `hidden.ts` と `Hideable.tsx` を書く。** 一覧は1回だけ読んで全部の部品で共有する（`useSyncExternalStore`）。ログイン状態が変わったら読み直す（`supabase.auth.onAuthStateChange`）。`hideItem` の成功で、すぐに画面から消える。
- [ ] **Step 4: `ReportButton` の通報画面に「この投稿を表示しない（通報はせずに）」を足す。** `authorId` の有無に関係なく出す。確認の文（`askConfirm`、okLabel「表示しない」）: 「この投稿を、あなたの画面に表示しないようにしますか？（相手には伝わりません。元に戻すときは「ブロックした人」の画面から）」
- [ ] **Step 5: `/mypage/blocked` に「表示しない投稿: N件」と「すべて元に戻す」を足す**（0件なら出さない）。
- [ ] **Step 6: 投稿を出している所を `Hideable` で包む。** 対象は、`grep -rn "<ReportButton" src` の全部の「その投稿のかたまり」と、通報ボタンはないが同じ投稿を出す一覧（`src/app/home/page.tsx`、`src/app/posts/page.tsx`、`src/components/student/StudentHomePosts.tsx`、`src/components/HomeQuestionsStrip.tsx`、`src/app/student/questions/page.tsx`、`src/components/mypage/GeneralAndItems.tsx` と `src/app/pts/[id]/page.tsx` の口コミのうち他人のもの）。`type` と `id` は、通報ボタンと同じ値にする。1件だけのページ（投稿の詳細など）は、本文を包み、「戻る」は残す。`quiz_question` は包まない（問題は隠さず、ボタンだけにする。`ReportButton` で `quiz_question` のときは「表示しない」を出さない）。
- [ ] **Step 7: `npm run verify`。** 開発サーバーで、ゲストの病院ページと `/pts?mode=ideas` が前と同じに出ることを確認（Review Focus 3）。
- [ ] **Step 8: SQL をユーザーに見せて OK → 本番に適用 → コミット・push**（「投稿ごとに「表示しない」を足す（匿名の投稿向け）」）

---

### Task 2: 通報がない所を足す（クラスのチャット・プロフィール）

**Files:**
- Create: `supabase/migrations/20261229_report_class_message_profile.sql`
- Modify: `src/lib/reports.ts`、`src/lib/quizClass.ts`、`src/components/ClassChat.tsx`、`src/components/teacher/ClassQuestions.tsx`、`src/components/AdminReports.tsx`、`src/app/pts/[id]/page.tsx`、`src/components/PortfolioView.tsx`

**Interfaces:**
- Consumes: `<Hideable>`、`public.is_blocked_by_me(uuid)`
- Produces:
  - `ReportTargetType` に `"class_message"`（表示名「クラスのメッセージ」）と `"profile"`（「プロフィール」）
  - `ClassMessage` に `author_id: string | null`（匿名で自分以外のときは `null`）
  - `quiz_class_messages_list` と `quiz_class_rooms` の最新の本文は、ブロックした人の分を除く

移行ファイルの中身: `reports_target_type_check` に2つ足す。`admin_list_reports` と `admin_resolve_report` は、`20261206_report_new_content.sql` の定義を丸ごと写して分岐を足す。
- `class_message`: 抜粋は本文。リンクは `null`。削除は `quiz_class_messages` の行を消す。
- `profile`: `target_id` は `pt_profiles.user_id`。抜粋は `full_name` と `biography`。リンクは `/pts/<pt_profiles.id>`。削除は、行は消さず、`biography, one_liner, profile_image, cover_image, why_pt, qualification_story, qualification_use, learning_now, strengths, interests` を `null` にする。
`quiz_class_messages_list` は `20261128_teacher_profiles.sql`、`quiz_class_rooms` は `20261127_class_chat_scores_reviews.sql` の定義が元。

- [ ] **Step 1: 確認の SQL（ロールバック内）。先に移行ファイルなしで実行して失敗を見る。** 確かめること: (a) 一般ユーザーが `class_message` と `profile` の通報を insert できる (b) テスト用のクラスと匿名の質問をロールバック内で作り、先生の立場の `quiz_class_messages_list` の結果で、その行の `author_id` と `author` が両方 `null`（Review Focus 5）(c) 先生が学生をブロックすると、その学生の行が結果から消える (d) 運営の立場で `admin_resolve_report(id, 'delete')` すると、メッセージが消える
- [ ] **Step 2: 移行ファイルを書き、確認が通るのを見る**
- [ ] **Step 3: `ClassChat` と `ClassQuestions` の、自分以外のメッセージに `<ReportButton targetType="class_message" targetId={m.id} authorId={m.author_id} />` を足し、`Hideable` で包む。** 匿名は `author_id` が `null` なので、自動で「通報」と「表示しない」だけになる。
- [ ] **Step 4: プロフィール（`/pts/[id]` の `BlockUserButton` の横と、公開ポートフォリオの下）に、他人のときだけ `<ReportButton targetType="profile" targetId={pt.user_id} />` を足す。** `authorId` は渡さない（ブロックのボタンが別にある）。
- [ ] **Step 5: ほかに漏れがないか調べる。** 他人が書いた文章や画像が出る画面を1つずつ見て（グループの名前・説明を含む）、通報がない所を一覧にする。足せるものはこのタスクで足し、足さないものは理由を `リサーチ/2026-11-30_AppStore学生版公開の下調べ.md` に書く。
- [ ] **Step 6: `npm run verify` → SQL を見せて OK → 適用 → コミット・push**

---

### Task 3: 不適切な言葉を、保存の前に断る

**Files:**
- Create: `supabase/migrations/20261230_banned_words.sql`
- Modify: `src/lib/supabase.ts`

**Interfaces:**
- Produces:
  - 表 `public.banned_words(word text primary key, 2文字以上)`。RLS 有効、`anon`・`authenticated` に権限なし（運営は Supabase の画面で足す）
  - `private.has_banned_word(p_text text) returns boolean`（両方を `lower(normalize(x, NFKC))` にして部分一致。空白は消さない）
  - トリガー関数 `private.reject_banned_words()`（引数は調べる列の名前。**更新では、値が変わった列だけ調べる**）。エラー文は「不適切な表現が含まれているため、投稿できません」

最初の語: `死ね` `氏ね` `殺すぞ` `ころすぞ` `ぶっ殺` `ぶっころ` `キチガイ` `きちがい` `ガイジ` `レイプする` `犯すぞ` `セックスしよう` `fuck you`

トリガーを付ける表と列:

| 表 | 列 |
|---|---|
| posts | title, content, case_title, conference_name |
| comments / messages / group_messages | content |
| groups | name, description |
| hospital_reviews / internship_reviews | comment |
| hospital_review_topics / hospital_questions / hospital_answers / student_answers / quiz_class_messages / profile_comments / scout_messages / org_posts | body |
| student_questions | title, body |
| exam_notes | tendency, recalled |
| clinical_ideas | title, goal, method, points, patient_traits, impressions, refs |
| training_methods | title, purpose, body_position, equipment, method, points |
| pt_profiles | full_name, biography, one_liner, why_pt, qualification_story, qualification_use, learning_now, strengths, interests |
| teacher_profiles | school_name, faculty, department |
| job_postings | title, description, requirements, benefits |
| organizations | name, description |

`users` には付けない（付けると、登録そのものが分かりにくいエラーで失敗するため）。

- [ ] **Step 1: 確認の SQL を書き、移行ファイルなしで失敗を見る**

```sql
do $$ declare t text; begin
  foreach t in array array['お前は死ね', 'ぶっ殺す', 'ＦＵＣＫ　ＹＯＵ', 'Fuck You', 'このキチガイ'] loop
    assert private.has_banned_word(t), t;
  end loop;
  foreach t in array array['壊死組織の除去', '脳死の判定', '自殺予防の研修', '性交痛の評価', '陰部の清拭', '細菌を殺す', '精神科の実習', '死亡率が下がった'] loop
    assert not private.has_banned_word(t), t;
  end loop;
end $$;
```
Review Focus 2 の確認（ロールバック内）: `posts` のこのトリガーだけを一時的に止めて、禁止語入りの行を作り（`alter table … disable trigger` → insert → enable）、別の列の `update` は成功し、本文を禁止語入りに書き換える `update` と新しい `insert` はエラーになることを `begin … exception when others` で確かめる。

- [ ] **Step 2: 移行ファイルを書き、確認が通るのを見る**
- [ ] **Step 3: `src/lib/supabase.ts` の `createClient` に `global.fetch` を足す。** 応答が 400 で、本文の JSON の `message` が上のエラー文と同じなら `notify(message, "error")`。応答はそのまま返す（`res.clone()` で読む）。これで、投稿の画面を1つずつ直さなくても理由が出る。`notify` の引数の形は `src/lib/notify.ts` に合わせ、読み込みが循環しないことを確認する。
- [ ] **Step 4: 本番の今のデータに当たる行がないか、件数だけ数える**（本文は出さない）。当たりが多い語は、一覧から外すかユーザーに聞く。
- [ ] **Step 5: `npm run verify` → SQL と語の一覧を見せて OK → 適用 → コミット・push**

---

### Task 4: 通報が来たら、運営にメールする

**Files:**
- Create: `supabase/migrations/20261231_report_notify.sql`
- Modify: `src/app/api/notify-email/route.ts`

**Interfaces:**
- Consumes: `app_config` の `notify_webhook_url` / `notify_webhook_secret`、`REPORT_TARGET_LABEL`、`REPORT_REASON_LABEL`
- Produces: 通知の種類 `report`。送る項目は `{ to, kind: "report", target_type, reason }`。本文・通報の詳しい内容・通報した人は送らない。

メール: 件名「通報が届きました」。本文は、種類、理由、`<SITE_URL>/admin`、「24時間を目安に確認してください」。

トリガー: `reports` の insert のあと、`admin_users` の人の `users.email` に送る。1人あたり24時間に20通まで（`email_log` の `kind = 'report'` で数える。`email_log` の kind に制限はない）。失敗しても通報は保存する（`exception when others then raise warning`）。作り方は `20261223_workplace_question_notify.sql` に合わせる。

- [ ] **Step 1: 確認の SQL（ロールバック内）。** 通報を1件 insert したあと、`net.http_request_queue` に `kind = report` の行が運営の人数分だけ増え、その中身に `detail` の文字列が含まれないこと。移行ファイルなしでは増えないことを先に見る。
- [ ] **Step 2: 移行ファイルを書き、確認が通るのを見る**
- [ ] **Step 3: `route.ts` の `KINDS` と本文に `report` を足す。** `target_type`・`reason` は、表示名の一覧にある値だけ使い、ほかは「不明」。
- [ ] **Step 4: `npm run verify` → コミット・push → `deploy:check`**（**送信口を先に公開してから**、DB を適用する）
- [ ] **Step 5: SQL を見せて OK → 適用。** 「あなた宛てに確認のメールが1通届く」と伝えて OK をもらってから、テストの通報を1件作り、届いたかをユーザーに聞く。テストの通報は管理画面で「問題なしで閉じる」。

---

### Task 5: 外部の AI に送る前の同意

同意が必要: 論文の AI モード、実習レポート支援、臨床アイデアの「AIに相談」。同意で止めない: 要旨の翻訳、題名の翻訳、検索語と関連語（プライバシーポリシーに送り先を書く）。

**Files:**
- Create: `src/lib/aiConsentCheck.ts`（ほかを読み込まない）、`src/lib/aiConsent.ts`、`src/app/mypage/ai-consent/page.tsx`、`scripts/ai-consent.test.mjs`
- Modify: `src/lib/server/gemini.ts`、`src/app/api/papers/ai/route.ts`、`src/app/api/student/report-helper/route.ts`、`src/app/api/ideas/suggest/route.ts`、`src/components/PaperSearch.tsx`、`src/app/student/report-helper/page.tsx`、`src/app/ideas/ai/page.tsx`、`src/app/student/settings/page.tsx`、`src/components/MyPageMenu.tsx`、`src/app/privacy/page.tsx`

**Interfaces:**
- Produces:
  - `AI_CONSENT_KEY = "ai_consent_at"`、`hasConsentMeta(meta: unknown): boolean`（その値が空でない文字列なら `true`）
  - `ensureAiConsent(): Promise<boolean>`（同意済みなら画面を出さず `true`。未同意なら `askConfirm`。同意で `supabase.auth.updateUser({ data: { ai_consent_at: <ISO日時> } })`。断った・保存に失敗は `false`。未ログインは画面を出さず `true`（今までどおり、サーバーが「ログインが必要」と返す））
  - `hasAiConsent(): Promise<boolean>`、`revokeAiConsent(): Promise<string | null>`
  - `requireAiConsent(user: User): Response | null` → 403 `{ code: "consent_required", error: "AIを使うには、送信への同意が必要です。画面を読み込み直してから、もう一度お試しください" }`

同意の画面の文（okLabel「同意して使う」）:

```
AIを使う前に、確認してください

・送る内容: あなたが入力・選択した内容（質問文と会話の流れ、検索で見つかった論文の題名と要約、実習レポートの文章、「AIに相談」で選んだ患者さんの状態）
・送り先: Google（Gemini API）
・今は無料枠のため、Googleのサービス改善に使われ、人が確認する場合があります
・患者さんや個人が分かる情報（氏名・病院名など）は入力しないでください

同意は「AIへの送信の同意」の画面で、いつでも取り消せます。
```

- [ ] **Step 1: テストを書く**

```js
// scripts/ai-consent.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { hasConsentMeta } from "../src/lib/aiConsentCheck.ts";

test("同意の記録があるときだけ true", () => {
  assert.equal(hasConsentMeta({ ai_consent_at: "2026-11-30T00:00:00Z" }), true);
  for (const m of [undefined, null, {}, { ai_consent_at: null }, { ai_consent_at: "" }, { ai_consent_at: true }]) {
    assert.equal(hasConsentMeta(m), false, JSON.stringify(m));
  }
});
```
- [ ] **Step 2: `node --test scripts/ai-consent.test.mjs` → FAIL（モジュールがない）**
- [ ] **Step 3: `aiConsentCheck.ts` を書く → PASS**
- [ ] **Step 4: `requireAiConsent` を書き、3つの窓口で、ログインの確認のあと・`takeAiQuota` の前に呼ぶ**（断った分は回数に数えない）。3つとも、ログインがないと 401 で断ることを確認済み。そのため、設計書の「ログインなしの場合は、端末で同意を覚える」は作らない。
- [ ] **Step 5: 3つの画面で、送る前に `ensureAiConsent()` を呼ぶ。** `false` なら何も送らず、入力した文は残す。`PaperSearch` は `handleAiTurn` を呼ぶ側で、入力欄を空にする前に確認する。
- [ ] **Step 6: `/mypage/ai-consent`（今の状態、同意の文、「同意を取り消す」）を作り、学生の設定の「ブロックした人」の近くと `MyPageMenu` にリンクを足す。**
- [ ] **Step 7: プライバシーポリシーの外部送信の表を直す。** Gemini の行に「実習レポート支援に入力した文章」「過去問の検索で入力した言葉（関連語を集めるため）」「論文の要旨（翻訳のため）」を足し、「AI モード・実習レポート支援・AI に相談は、同意した場合だけ送ります」を書く。MyMemory の行に「Gemini が使えないときは、論文の要旨も送ります」を足す。「これらは保存しません」は、今のまま使える（3つの窓口にデータベースへの書き込みがないことを、2026-11-30にコードで確認）。改定日を更新する。**公開する前に、直した文をユーザーに見せる。**
- [ ] **Step 8: 確認。** 開発サーバーで、同意の記録がないテスト用アカウント（`E2E_EMAIL`。使えない場合は、確認できなかったと報告する）で、断る → 入力が残り、通信が出ない／同意する → 動く／取り消す → もう一度聞かれる（Review Focus 4）。ログインなしで 3 つの窓口に POST して、前と同じ応答（401 など）が返ることを `curl` で確かめる。
- [ ] **Step 9: `npm run verify` → コミット・push**

---

### Task 6: アプリの中の登録は学生だけ・不要な案内を隠す

**Files:**
- Create: `scripts/native-ui.test.mjs`
- Modify: `src/app/register/page.tsx`、`src/app/login/page.tsx`、`src/components/site/SiteRegister.tsx`、`src/lib/install.ts`

**Interfaces:**
- Consumes: `isNativeApp()`（`src/lib/biometric.ts`）
- Produces: `node scripts/native-ui.test.mjs [URL]`（省略時 `http://localhost:3000`）。アプリのふりは `page.addInitScript(() => { window.CapacitorCustomPlatform = { name: "ios" }; })`。この方法で `isNativeApp()` が `true` になるかは未確認。実装しても左の列が通らなければ、`@capacitor/core` の判定の中身を読んで直す。

- [ ] **Step 1: テストを書く**（`scripts/e2e.mjs` と同じく Chrome を使う。何も送信しない）

| 画面 | アプリのふり | ふつうのブラウザ |
|---|---|---|
| `/login` | 「新規登録」のリンクがある（`/register` へ） | リンクがない（今のまま） |
| `/register` と `/register?type=teacher`、`?type=org` | 種類の選択肢がない。「卒業予定（3月卒業の年）」がある。先生・採用担当の欄がない | `/register` に種類の選択肢が4つある |
| `/kuchikomi/register` | `/register` に移る | 移らない |

- [ ] **Step 2: 実行して FAIL を見る**
- [ ] **Step 3: `register/page.tsx`** — `native` の状態を `useEffect` で決め（サーバーの描画と食い違わないように）、`?type=` を読んだあとで `accountType="student"`・`isOrg=false` にする。アプリでは種類の選択の欄を出さない。見出しの下に「学生の方の登録です。」と出す。すでにアカウントがある人向けの「ログイン」はそのまま。
- [ ] **Step 4: `login/page.tsx`** にアプリのときだけ「はじめての方は 新規登録」を足す。`SiteRegister` はアプリのとき `router.replace("/register")`。
- [ ] **Step 5: `useInstall` はアプリのとき `"installed"` にする。** `AddToHomeButton` は `installed` で何かを表示する（25行目）ので、アプリでは何も出ないようにする。「ホーム画面に追加」の文言が、アプリのふりの `/mypage`・`/home` に出ないこと。
- [ ] **Step 6: テストが PASS → `npm run verify` → コミット・push → 本番で `node scripts/native-ui.test.mjs https://relight-1wet.vercel.app`**

---

### Task 7: 「今日の10問」の通知（端末の中の通知）

**Files:**
- Create: `src/lib/reminderTime.ts`（ほかを読み込まない）、`src/lib/dailyReminder.ts`、`src/components/DailyQuizReminder.tsx`、`src/components/NativeBridge.tsx`、`scripts/reminder.test.mjs`
- Modify: `package.json`、`ios/`（`npx cap sync ios`）、`src/app/layout.tsx`、`src/app/student/settings/page.tsx`、`src/app/notifications/page.tsx`、`src/components/DeleteAccountForm.tsx`

**Interfaces:**
- Produces:
  - `parseReminderTime(v: string): { hour: number; minute: number } | null`
  - `reminderAvailable(): boolean`（`isNativeApp() && Capacitor.isPluginAvailable("LocalNotifications")`）
  - `getReminderTime(): string | null`（`localStorage` の `relight-daily-quiz`。読めなければ `null`）
  - `setReminderTime(time: string | null): Promise<"ok" | "denied" | "failed">`（`null` で取り消し。通知の id は `1001`。毎日くり返し。保存は成功してから）
  - 通知: 題「今日の10問」、本文「約3分。解くと、すぐに解説が読めます」、`extra.path = "/student/quiz/play?mode=unanswered&n=10&order=random"`
  - `<DailyQuizReminder />`（使えない環境では何も出さない。初期はオフ。オンにしたときだけ許可を求める。時刻の初期値 `19:00`。断られたら「iPhoneの「設定」で通知を許可すると使えます」）
  - `<NativeBridge />`（通知を押したら、`extra.path` が `/student/quiz/` で始まるときだけ開く）

- [ ] **Step 1: テストを書く**

```js
// scripts/reminder.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { parseReminderTime } from "../src/lib/reminderTime.ts";

test("時刻の読み取り", () => {
  assert.deepEqual(parseReminderTime("19:00"), { hour: 19, minute: 0 });
  assert.deepEqual(parseReminderTime("07:05"), { hour: 7, minute: 5 });
  for (const v of ["", "24:00", "12:60", "7:5", "abc", "19:00:00"]) assert.equal(parseReminderTime(v), null, v);
});
```
- [ ] **Step 2: FAIL を見る → `reminderTime.ts` を書く → PASS**
- [ ] **Step 3: `npm install @capacitor/local-notifications@^8` → `npx cap sync ios`。** 毎日くり返す指定（`schedule.on`）とタップの受け取り（`localNotificationActionPerformed`）は、入った版の型定義で確かめる。
- [ ] **Step 4: 残りの部品を書く。** 設定欄は、学生の設定と `/notifications`（卒業して PT になった人が止められるように）。`NativeBridge` は `layout.tsx` に置く。退会が成功したら `setReminderTime(null)`。
- [ ] **Step 5: `native-ui.test.mjs` に追加:** 通知の部品がない状態（アプリのふりのみ）で `/notifications` に「今日の10問」が出ず、コンソールエラーもない（Review Focus 1）。ログインが要る画面を開けない場合は、その旨を表示して飛ばす。
- [ ] **Step 6: `npm run verify` → コミット・push。** 実際の通知は Task 9 で確かめる。

---

### Task 8: 一問一答の出典と、確認前の問題が出ないことの確認

**Files:**
- Modify: `src/app/student/quiz/play/page.tsx`、`src/app/student/quiz/mock/page.tsx`
- Create（漏れがあった場合だけ）: `supabase/migrations/20270101_quiz_hide_unreviewed.sql`

- [ ] **Step 1: `quiz_questions` を読む関数を全部調べる。** 2026-11-30 時点で、本文に `official` も `approved` も出てこない関数がある（`quiz_public_*`、`quiz_exam_questions`、`quiz_print_exam`、`quiz_list_questions_kw`、`quiz_mode_counts_kw`、`quiz_teacher_search_questions`、`quiz_assignment_*`、`quiz_answer`、`quiz_reveal`、`quiz_grade` など）。各関数の定義を `pg_get_functiondef` で読み、間接の絞り込み（`quiz_pool`、回の番号）も含めて、`review_status = 'pending'` の問題を利用者に返さないかを判定する。
- [ ] **Step 2: 呼び出して確かめる（ロールバック内）。** 学生の立場で、一覧・検索・模試・印刷・公開ページの関数を呼び、結果に pending の id が0件。漏れがあれば、移行ファイルで絞り込みを足し（SQL を見せて OK → 適用）、同じ確認が通ることを見る。
- [ ] **Step 3: 出典の利用条件を公式で確かめる。** 厚生労働省のサイトの利用規約（公共データ利用規約 PDL1.0）と出典の書き方を開いて読み、確認日と URL を `リサーチ/2026-11-30_AppStore学生版公開の下調べ.md` に書く。記録と違えば、止めてユーザーに伝える。
- [ ] **Step 4: 解く画面と模試の画面の下に、公式の問題（`source = 'official'`）のとき「問題・正答の出典: 厚生労働省ホームページ（理学療法士国家試験の問題および正答）」を出す。** AI 作成の問題には出さない。解説の注意書きが公式の問題の解説にも必要かは、`explanation_source` の表示を見て判断し、理由を記録する。
- [ ] **Step 5: 医療の内容の注意書きを確かめる（審査ルール1.4.1）。** 一問一答、検査・疾患・解剖・臓器のコラム、臨床アイデア、ROM・MMT・筋の学習の画面で、「判断は教科書・指導者・医師に確認」の趣旨の文があるかを1つずつ開いて見る。ない画面には、短い1文を足す。
- [ ] **Step 6: `npm run verify` → コミット・push**

---

### Task 9: シミュレーターで通して確認し、壊れた所を直す

**前提:** Task 1〜8 が本番に公開されている（アプリは本番を表示するため）。

**Files:**
- Modify: `ios/App/App/Info.plist`、壊れていた所の `src/`

- [ ] **Step 1: `Info.plist` に利用目的の文を足す**（今は Face ID の分だけ。写真や動画を選ぶ欄で「撮る」を選ぶと、文がないとアプリが落ちる）
  - `NSCameraUsageDescription`: 「投稿やプロフィールに載せる写真・動画を撮るために使います。」
  - `NSMicrophoneUsageDescription`: 「投稿する動画の音声を録るために使います。」
  - `NSPhotoLibraryUsageDescription`: 「投稿やプロフィールに載せる写真・動画を選ぶために使います。」
- [ ] **Step 2: `attach` → `npx cap sync ios` → ビルド → `launch`。** ログインが必要な所は、ユーザーにシミュレーターでテスト用アカウントを入力してもらう。
- [ ] **Step 3: 表の項目を順に確かめ、結果を `docs/IOS.md` に残す**

| 確かめること | 期待する結果 | だめなときの直し方 |
|---|---|---|
| 起動 → ログイン → 学生ホーム → 一問一答を3問 | 止まらない。出典が出る | 原因を調べて直す |
| ログイン画面から新規登録の画面へ（送信はしない） | 学生だけ | Task 6 を直す |
| 外部サイトのリンク（論文、厚生労働省） | Safari で開き、アプリに戻れる | |
| 登録画面の規約・プライバシーポリシー | 読めて、入力に戻れる（入力が消えない） | アプリでは同じ画面で開かない形にする |
| PDF保存（ポートフォリオ、先生の画面）と共有ボタン（投稿・グループ・招待） | 共有の画面が出る | アプリでは隠す |
| 一問一答の印刷ページの印刷ボタン | 何か起きる | アプリではボタンを隠し、「パソコンかSafariで印刷できます」と出す |
| 試験メモと資格の添付ファイルを開く（`window.open`） | 開ける | |
| 写真の選択・撮影の欄 | 落ちない | |
| 「今日の10問」をオン → 2分後の時刻 → ホームに戻る → 通知を押す | 一問一答が開く。オフで届かなくなる | Task 7 を直す |
| 通知を許可しない | ほかの機能は全部使える | |
| 通報・ブロック・表示しない | その場で消える | |
| 退会の画面 | 開ける（実行はしない） | |
| 機内モードで起動 | 真っ白でなく、何か案内が出る | 出なければ、Capacitor の `server.errorPath` で案内のページを出す |
| iPad の画面（審査で使われることがある） | 崩れない。対応しないなら iPhone だけの設定にする | |

- [ ] **Step 4: 直した所は `npm run verify` → コミット・push し、同じ項目をもう一度確かめる**

---

### Task 10: 提出の準備

**Files:**
- Modify: `docs/appstore-listing.md`、`docs/IOS.md`
- Create: `docs/appstore/`（スクリーンショット）

- [ ] **Step 1: 公式ページで今の決まりを確かめ、確認日と URL を残す** — スクリーンショットの大きさと枚数、年齢区分の質問、App のプライバシーの項目、掲載文の文字数、教育カテゴリ。
- [ ] **Step 2: 掲載文を書き直す。** カテゴリは教育。一問一答が主役、卒業後も同じアカウントで使える。数字（問題数・回）は、提出の日に本番 DB で数える。公式の機関と関係があるように書かない。
- [ ] **Step 3: プライバシーの回答案を作る。** `/privacy` と実際のコード（アクセス集計、エラーの記録、Meta ピクセルがオフであること、AI と翻訳の送信先）に合わせる。`ios/App/App/PrivacyInfo.xcprivacy` と食い違いがないか確かめる。
- [ ] **Step 4: 年齢区分の回答案と、審査担当向けのメモ（英語と日本語）を作る。** 投稿の安全対策の場所、AI の同意の場所、退会の場所、通知の出し方、Web を表示するアプリであることとアプリの中だけの機能（Face ID、通知）を書く。
- [ ] **Step 5: スクリーンショットを撮る。** 実在の人の名前・投稿・施設の点数が写らない画面にする。
- [ ] **Step 6: ユーザーの作業を、順番つきの一覧にする** — Developer Program の登録（個人。本名が表示される）、Bundle ID の確定（決まったら `capacitor.config.ts` と Xcode を直す）、署名、審査用の学生アカウントと先生のクラスの用意（パスワードはユーザーが決めて、App Store Connect にだけ入力）、TestFlight、Vercel の有料化の判断、提出。
- [ ] **Step 7: 設計書の「作るもの」を1つずつ見直し、できていないことを一覧にして報告する。** `docs/ARCHITECTURE.md` の通報・ブロック・メール通知の節に、今回の追加を書く。コミット・push。
