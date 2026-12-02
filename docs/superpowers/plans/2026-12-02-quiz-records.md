# 一問一答の「記録の分離」と「復習」 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 科目と回の「解いた記録」を分け、間違えた問題を「復習」に入れて、復習の中で正解するまで残し、「おまかせ」で間違いを先に出す。

**Architecture:** 今の記録 `quiz_progress` は「全体の記録」として変えない。科目・回の％用の表 `quiz_progress_scope` と、復習の入れ物 `quiz_review_queue` を足す。答え合わせの関数が「どこから来たか」を受け取り、両方を更新する。一覧・数・％の関数を、この表から読むように直す。画面は、出題の設定を消し、復習に選択画面を足す。

**Tech Stack:** Next.js、Supabase（Postgres・RLS）、playwright-core、`node --test`

**Spec:** `docs/superpowers/specs/2026-12-02-quiz-records-design.md`

## Global Constraints

- **作業は、別の作業場所（git worktree）で行う。** `git worktree add ../physinno-quiz-records -b quiz-records`。`node_modules` と `.env.local` は、元のフォルダから、シンボリックリンクで使う。共有フォルダの `main` では、このタスクのコミットをしない（ほかのセッションの push で、データベースより先に公開されるのを防ぐ）。
- **公開の順番は、データベースが先、コードが後。** 本番に当てる前に、移行のSQLをユーザーに見せて、OKをもらう。
- 移行ファイルは、`20270106_quiz_records_write.sql` と `20270107_quiz_records_read.sql`。新しい表は RLS を有効にし、利用者には直接の権限を与えない（関数から読み書きする）。`security definer` の関数は `set search_path = ''`、`revoke ... from public, anon`、`grant ... to authenticated`。
- 古いWeb（キャッシュ）や古いアプリが、新しいデータベースに対して動く状態を保つ。`quiz_answer(p_question, p_choice)` の2引数の呼び出し、`quiz_list_questions` の `all` / `unanswered` / `wrong` / `bookmarked` は、そのまま使える。
- 学生の画面の構成と文字サイズは、「出題の設定」のカードを消す以外は変えない。
- 先生の画面・クラスの課題・連続日数・学校ランキングは、今のまま動く（`quiz_progress` は変えない）。
- コミットの末尾: `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`。日本語のコミットメッセージ。

### データベースの確認の方法（Task 1・2 で共通）
`execute_sql` で、`begin; <移行ファイルの中身> <確認のSQL> rollback;` を実行する（本番には何も残らない）。確認は `do $$ begin assert …; end $$;` で書く。利用者のふりは次のとおり。

```sql
select set_config('request.jwt.claims', json_build_object('sub', '<users の id>', 'role', 'authenticated')::text, true);
set local role authenticated;
```
利用者の id は `select id from public.users where account_type = 'student' order by created_at limit 2` で取る（画面・文書には書かない）。確認用の問題は `select id, exam_no, session, no, unit from public.quiz_questions where source='official' and not excluded and unit = (select unit … ) limit 5` などで、ロールバックの中で選ぶ。`quiz_answer` の「5秒以内の同じ送信は数えない」ので、同じ問題を続けて答える確認は、`quiz_progress.updated_at` を `now() - interval '1 minute'` に戻してから行う。

## Review Focus

1. 古いWeb・古いアプリが、2引数の `quiz_answer` と、今までの `p_mode` で呼ぶ → 動く。回の％は0のまま（Task 1・2）。
2. 同じ問題を5秒以内に2回送る → 科目・回の記録と復習の入れ物が、二重に数えられない（Task 1）。
3. 科目で正解しても復習に残る。復習で正解すると消える。消えたあと、また間違えると、また入る（Task 1）。
4. 科目に、間違いが数百問ある（上限300を超える）→ 「おまかせ」で、間違いが先に来て、上限で切られない（Task 2）。
5. 記録が1件もない新しい利用者 → ％は「0%」か「-」。`NaN` が出ない。復習のタイルは「まだなし」（Task 4）。
6. 先生のクラスの進み具合・学校ランキング・連続日数が、今までどおり返る（Task 2）。

---

### Task 1: 書き込み側（表・引き継ぎ・答え合わせ・模擬試験の採点）

**Files:**
- Create: `supabase/migrations/20270106_quiz_records_write.sql`

**Interfaces:**
- Produces:
  - 表 `public.quiz_progress_scope(user_id uuid → auth.users on delete cascade, question_id uuid → quiz_questions on delete cascade, scope text check in ('unit','exam'), attempts integer not null default 0, correct_count integer not null default 0, last_correct boolean, updated_at timestamptz not null default now(), primary key (user_id, question_id, scope))`。索引 `(user_id, scope)`。
  - 表 `public.quiz_review_queue(user_id uuid → auth.users on delete cascade, question_id uuid → quiz_questions on delete cascade, added_at timestamptz not null default now(), primary key (user_id, question_id))`。
  - 2つとも `enable row level security`、ポリシーなし、`revoke all ... from public, anon, authenticated`、`grant all ... to service_role`。
  - `public.quiz_answer(p_question uuid, p_choice integer[], p_scope text default null) returns jsonb`。古い2引数の関数は `drop function` で消してから作り直す。
  - `public.quiz_grade(...)` は、引数と戻り値を変えない。

**動き:**
- `quiz_answer`: 今の定義（`quiz_progress` の更新・5秒の二重送信の除外・戻り値）を、そのまま写す。加えて `p_scope` が `null`・`'unit'`・`'exam'`・`'review'` 以外なら `raise exception 'bad scope'`。`v_dupe` が偽のときだけ、次を行う: ①`p_scope in ('unit','exam')` なら、`quiz_progress_scope` の（利用者・問題・その種類）の行を、`quiz_progress` と同じ書き方で追加・更新する。②不正解なら、`quiz_review_queue` に追加する（すでにあれば何もしない）。どの `p_scope` でも。③正解で `p_scope = 'review'` なら、`quiz_review_queue` から、その行を消す。
- `quiz_grade`: 今の定義を写す。`v_dupe` が偽のとき、選んだ答えがあって不正解の問題は、`quiz_review_queue` に追加する（空欄は追加しない）。
- 引き継ぎ（同じファイルの最後）: `quiz_progress` の全行を、`quiz_progress_scope` に `'unit'` で写す（回数・正解数・最後の正誤・更新日時をそのまま）。`quiz_progress` のうち `last_correct = false` の行を、`quiz_review_queue` に写す（`added_at` は `updated_at`）。

- [ ] **Step 1: 確認のSQLを書き、移行ファイルなしで実行して、失敗を見る。** 確かめること:
  - (a) 新しい表がない（`to_regclass('public.quiz_progress_scope')` が `null`）。Expected: assert 失敗
  - (b)〜(i) は、移行ファイルを入れた状態で、同じSQLに続けて書く:
  - (b) 科目から（`p_scope='unit'`）不正解で答える → `quiz_progress_scope` に `unit` の行（attempts=1, last_correct=false）、`quiz_review_queue` に1行、`exam` の行は0。
  - (c) 続けて、科目から正解で答える（1分前に戻したあと）→ `unit` の行は attempts=2, last_correct=true。**復習の行は残る**（Review Focus 3）。
  - (d) 復習から（`p_scope='review'`）不正解で答える → 復習の行は残る。科目の行の attempts は変わらない。
  - (e) 復習から正解で答える → 復習の行が消える。`quiz_progress` の attempts は増える。
  - (f) 消えたあと、回から（`'exam'`）不正解で答える → 復習に戻る。`exam` の行ができる。
  - (g) 5秒以内に同じ問題を同じ答えで2回送る → 科目の attempts が1のまま（Review Focus 2）。
  - (h) 2引数で呼ぶ → 動く。`quiz_progress` は更新され、`quiz_progress_scope` の行は増えない（Review Focus 1）。`p_scope='bad'` → 例外。
  - (i) `quiz_grade` で、1問を不正解で採点 → 復習に入る。空欄の問題は入らない。
- [ ] **Step 2: 移行ファイルを書く。** 本番の今の `quiz_answer`・`quiz_grade` の定義は `pg_get_functiondef` で読み、そこからの変更だけにする。
- [ ] **Step 3: `begin … rollback` の中で、Step 1 の確認が通ることを見る。** あわせて、引き継ぎの件数を確かめる: `quiz_progress_scope` の `unit` が 2,274 行（作業の日の `quiz_progress` の行数と同じ）、`quiz_review_queue` が `last_correct = false` の行数（2026-12-02 時点で 748）。
- [ ] **Step 4: コミット**（worktree の `quiz-records` ブランチ）。**まだ本番には当てない。** 本番への適用は、Task 2 のあとに、まとめて確認をもらう。

---

### Task 2: 読み出し側（一覧・数・％・復習の科目別）

**Files:**
- Create: `supabase/migrations/20270107_quiz_records_read.sql`

**Interfaces:**
- Consumes: Task 1 の2つの表。
- Produces:
  - `quiz_list_questions(p_unit text, p_exam integer, p_mode text, p_limit integer, p_shuffle boolean)`（引数・戻り値の形は今のまま。`create or replace`）
  - `quiz_mode_counts(p_unit text, p_exam integer)`（同上）
  - `quiz_list_units()`・`quiz_list_exams()`（同上。`answered`/`correct` の出どころだけ変わる）
  - `public.quiz_overall_progress() returns table(total integer, answered integer, correct integer)`
  - `public.quiz_review_units() returns table(id text, name text, field text, sort integer, wrong integer)`

**動き（共通）:** 「種類」`sc` は、`p_unit` があれば `'unit'`、なければ `p_exam` があれば `'exam'`、どちらもなければ `null`。`sc` が `null` でないとき、「解いた回数・最後の正誤」は `quiz_progress_scope`（その種類）から、`null` のときは `quiz_progress` から取る。ブックマークは、いつも `quiz_progress`。どの関数も、今までの条件（`not q.excluded`・`q.source = 'official'`・`quiz_can_use()`）を残す。

- `quiz_list_questions`: `p_mode` が `all` → 絞らない、`unanswered` → 解いた回数が0、`wrong` → `quiz_review_queue` にある（`p_unit`・`p_exam` の絞り込みは効く）、`bookmarked` → ブックマーク、**`auto` → 絞らない**。並び順: `auto` のときだけ、最初に（最後の正誤が偽 → 0、解いた回数が0 → 1、それ以外 → 2）。そのあと、今までどおり（`p_shuffle` ならランダム、そうでなければ `exam_no desc, session, no`）。上限は今のまま `least(coalesce(p_limit, 300), 300)`。戻り値の `last_correct` は、上の「最後の正誤」。
- `quiz_mode_counts`: `all_count`・`unanswered`（解いた回数が0）・`bookmarked` は上の取り方。`wrong` は、`quiz_review_queue` の件数（`p_unit`・`p_exam` の絞り込みつき）。
- `quiz_list_units`: `answered` = `quiz_progress_scope`（`unit`）で `attempts > 0` の問題数、`correct` = 同じく `last_correct` が真の問題数。`quiz_list_exams`: 同じく `exam` の記録。
- `quiz_overall_progress`: `total` = 公式で除外でない問題の数、`answered` = `quiz_progress` で `attempts > 0`、`correct` = 同じく `last_correct` が真。1行を返す（記録がなくても0を返す）。
- `quiz_review_units`: `quiz_review_queue` と問題の `unit` を結んで、科目ごとの件数（1以上だけ）。名前・分野・並びは `quiz_units` から。

- [ ] **Step 1: 確認のSQLを書く（Task 1 の移行ファイルを入れたうえで、Task 2 の移行ファイルなしで実行して、失敗を見る）。** 確かめること:
  - (a) `quiz_overall_progress()` がない。Expected: 関数がない、のエラー
  - (b)〜(h) は、移行ファイルを入れた状態で:
  - (b) 科目で答えた問題は、`quiz_list_units` の `answered` に出て、同じ問題を含む回の `quiz_list_exams` の `answered` は増えない。回で答えた問題は、逆。
  - (c) `quiz_list_questions(p_unit => X, p_mode => 'auto', p_shuffle => false)` で、その科目に、①間違い（記録の最後が偽）②未回答③正解済み、の問題を用意（ロールバックの中で、記録を直接入れる）→ 戻りの先頭から、①→②→③の順に並ぶ。`p_limit` を、①の数と同じにすると、戻りが全部①（Review Focus 4）。
  - (d) `p_mode => 'unanswered'`・`'all'`・`'bookmarked'`・今までの `'wrong'` で、エラーなく返る（Review Focus 1）。`'wrong'` は、復習の入れ物にある問題だけ。`p_unit` を付けると、その科目の分だけ。
  - (e) `quiz_mode_counts(null, null).wrong` が、`quiz_review_queue` の件数と同じ。
  - (f) 記録が1件もない利用者で、`quiz_overall_progress()` が `(total>0, 0, 0)`、`quiz_list_units()` の `answered` が全部0、`quiz_review_units()` が0行。
  - (g) `quiz_review_units()` の件数の合計 = `quiz_mode_counts(null,null).wrong`。
  - (h) 先生の関数 `quiz_class_progress(<クラスid>)`、`quiz_school_ranking()`、`quiz_streak()` が、エラーなく返る（Review Focus 6）。クラスがない場合は、ロールバックの中で作る。
- [ ] **Step 2: 移行ファイルを書く。** 今の定義は `pg_get_functiondef` で読み、変更するのは、上の動きだけ。権限は、今の関数と同じ（`has_function_privilege` で、変更の前後を比べる）。新しい2関数は、`authenticated` のみ。
- [ ] **Step 3: `begin … rollback` の中で、Task 1 と Task 2 の両方の移行ファイル＋確認が通ることを見る。**
- [ ] **Step 4: コミット**（worktree）。**ここで、ユーザーに、2つの移行ファイルのSQLを見せて、OKをもらう。** OKが出たら、本番に当てる（Task 5）。

---

### Task 3: 画面の部品（記録の種類・取得関数）と答え合わせ

**Files:**
- Create: `src/lib/quizScope.ts`（ほかを読み込まない）、`scripts/quiz-scope.test.mjs`
- Modify: `src/lib/quiz.ts`、`src/app/student/quiz/play/page.tsx`

**Interfaces:**
- Produces:
  - `type AnswerScope = "unit" | "exam" | "review" | null`
  - `answerScope(p: { mode: string; unit: string | null; exam: number | null; assignment: string | null; keyword: unknown }): AnswerScope`: `assignment` があれば `null`、`keyword` があれば `null`、`mode === "wrong"` なら `"review"`、`unit` があれば `"unit"`、`exam` があれば `"exam"`、それ以外は `null`。
  - `QuizMode` に `"auto"` を足す（`MODE_LABEL.auto = "おまかせ"`）。`answerQuestion(questionId: string, choice: number[], scope?: AnswerScope)`（`p_scope: scope ?? null` を送る）。
  - `getOverallProgress(): Promise<{ total: number; answered: number; correct: number }>`（`quiz_overall_progress`。失敗は全部0）
  - `listReviewUnits(): Promise<{ id: string; name: string; field: string; sort: number; wrong: number }[]>`（`quiz_review_units`。失敗は空）

- [ ] **Step 1: テストを書く**

```js
// scripts/quiz-scope.test.mjs  node --test scripts/quiz-scope.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { answerScope } from "../src/lib/quizScope.ts";

const base = { mode: "auto", unit: null, exam: null, assignment: null, keyword: null };

test("解いた場所で、記録の種類が決まる", () => {
  assert.equal(answerScope({ ...base, unit: "anatomy" }), "unit");
  assert.equal(answerScope({ ...base, exam: 61 }), "exam");
  assert.equal(answerScope({ ...base, mode: "wrong" }), "review");
  assert.equal(answerScope({ ...base, mode: "wrong", unit: "anatomy" }), "review");
});

test("課題・キーワード・範囲なしは、科目・回に入れない", () => {
  assert.equal(answerScope({ ...base, unit: "anatomy", assignment: "a1" }), null);
  assert.equal(answerScope({ ...base, unit: "anatomy", keyword: { keyword: "x" } }), null);
  assert.equal(answerScope(base), null);
  assert.equal(answerScope({ ...base, mode: "bookmarked" }), null);
});
```
- [ ] **Step 2: `node --test scripts/quiz-scope.test.mjs` → FAIL（モジュールがない）。**
- [ ] **Step 3: `quizScope.ts` を書く → PASS。**
- [ ] **Step 4: `quiz.ts` に、上の型・関数を足す。** `MODES` に `auto` が入ること（`readParams` が受け付ける）。
- [ ] **Step 5: 問題の画面（`play/page.tsx`）の `answerQuestion(q.id, choice)` を、`answerQuestion(q.id, choice, answerScope(params))` にする。** `params.mode === "wrong"` の「間違いがない」の文言は、「復習する問題はありません」に直す（今の文言を確かめてから）。
- [ ] **Step 6: `npx tsc --noEmit` と `node --test scripts/*.test.mjs` が通る。コミット**（worktree）。

---

### Task 4: 一問一答のトップ（設定を消す・復習の選択・全体の数字）

**Files:**
- Create: `src/components/student/ReviewChooser.tsx`、`scripts/quiz-hub-ui.test.mjs`
- Modify: `src/components/student/StudyHub.tsx`

**Interfaces:**
- Consumes: `getOverallProgress`・`listReviewUnits`・`getModeCounts`（Task 3）
- Produces: `<ReviewChooser open: boolean, onClose: () => void, total: number />`。開いているあいだ `role="dialog" aria-modal="true"`、Escape と背景で閉じる。中身: 「ごちゃ混ぜで解く（{total}問）」のリンク（`/student/quiz/play?mode=wrong&n=0&order=random`）、「科目ごとに解く」の見出しと、`listReviewUnits()` の科目の一覧（分野ごとにまとめない、並び順は `sort`）。各行は「{name}　{wrong}問」で、`/student/quiz/play?mode=wrong&unit=<id>&n=0&order=seq` へのリンク。読み込み中は「読み込み中…」、0科目なら「復習する問題はありません」。

**変更（`StudyHub.tsx`）:**
- 「出題の設定」のカード（`aria-label="出題の設定"`）と、`mode`・`order`・`n` の状態を消す。
- 科目・回の行のリンク: `/student/quiz/play?unit=<id>&mode=auto&n=0&order=seq`、`/student/quiz/play?exam=<回>&mode=auto&n=0&order=seq`。キーワード検索: `href` に `mode=all&n=0&order=random`（今の「おまかせ」で全問になっていた動きと同じ）。`hasUnanswered` の引数と判定は消す。
- 「復習」のタイル: 数が0のときは今のまま「まだなし」。1以上なら、押すと `ReviewChooser` が開く（リンクではなくボタン）。タイルの数は `counts.wrong`（復習の入れ物の件数）。
- 一番上の「解いた・正解・正答率」と棒: `getOverallProgress()` から。`total === 0` や `answered === 0` で、`NaN` や `Infinity` を出さない（`percent()` の今の挙動を確かめ、`answered > 0` のときだけ％を出す）。

- [ ] **Step 1: 画面のテストを書く（偽のログインと偽の応答。本物のデータベースは呼ばない）。** `scripts/ai-consent-ui.test.mjs` と同じやり方（`sb-lfpbrdwfzxdmdayudxxn-auth-token` に偽のセッション、`supabase.co` へのリクエストを `route` で差し替え）で、`/study` を開く。`users` の取得には `account_type: "student"` を返し、`rpc/quiz_list_units`・`quiz_list_exams`・`quiz_mode_counts`・`quiz_streak`・`quiz_overall_progress`・`quiz_review_units`・`quiz_mock_summary`（実際のRPC名は `src/lib/quiz.ts` で確かめる）に、固定のJSONを返す。確かめること:
  - 「出題の設定」のカードがない。
  - 科目の行のリンクに `mode=auto`・`n=0`・`order=seq` が含まれる。回の行も同じ。
  - 復習のタイルを押すと、`role=dialog` が開き、「ごちゃ混ぜで解く（N問）」のリンクと、科目の行（問題数つき）が出る。Escape で閉じる。
  - 偽の応答が「記録なし」（`answered: 0`）のとき、画面に `NaN` がない。復習のタイルは「まだなし」（Review Focus 5）。
  偽のログインでは `/study` が開けない場合は、その理由を台帳に書き、この確認は、型・ビルドと、人が見る確認に回す（Task 5 で、ユーザーに頼む）。
- [ ] **Step 2: 実行して失敗を見る**（今の画面には、設定のカードがあり、選択の画面がない）。Expected: FAIL
- [ ] **Step 3: `ReviewChooser.tsx` を書く。** ダイアログの作りは、`ReportButton.tsx` の画面（Escape・背景クリック・`aria-labelledby`）に合わせる。
- [ ] **Step 4: `StudyHub.tsx` を直す。→ テストが PASS。** `npx tsc --noEmit`、`npm run verify`。
- [ ] **Step 5: コミット**（worktree）。

---

### Task 5: 公開（データベース → コード）と、本番の確認

- [ ] **Step 1: ユーザーの「OK」を待つ**（Task 2 の Step 4 で、SQLを見せた）。OKが出るまで、本番に何も当てない。
- [ ] **Step 2: 本番に当てる。** `20270106_quiz_records_write.sql`、`20270107_quiz_records_read.sql` の順（`apply_migration`）。当てた直後に、Task 1・2 の確認のSQLを、**本番の状態で**（`begin … rollback` で、移行ファイルなしで）もう一度実行して、通ることを見る。引き継ぎの件数も確かめる。`node scripts/security-check.mjs` が全部合格。
- [ ] **Step 3: この時点の古いWebが動くことを確かめる**（古いWebは、まだ公開中）。`node scripts/e2e.mjs https://relight-1wet.vercel.app` が全部通る。
- [ ] **Step 4: コードを公開する。** worktree の `quiz-records` を、`main` の最新に重ねて（`git rebase origin/main`）、`npm run verify` が通ってから、`git push origin quiz-records:main`。`npm run deploy:check`。
- [ ] **Step 5: 本番の画面で確かめる。** `node scripts/quiz-hub-ui.test.mjs https://relight-1wet.vercel.app`（偽のログインで通せる場合）。ログインしての実際の動き（科目で解いて回の％が増えない・途中でやめて再開すると間違いが先頭・復習で正解すると消える）は、ユーザーのテスト用の学生アカウントでの確認が要る。確認の手順を、短く書いて、ユーザーに渡す。
- [ ] **Step 6: worktree を片付ける**（`git worktree remove`）。設計書・`docs/ARCHITECTURE.md` の「過去問ドリル」の節に、記録の分離と復習の入れ物を、数行で書く。コミット・push。
