// 公式の問題の出典表示（厚労省の利用規約 PDL1.0: 出典とページのURL、加工したことを書く）。node --test scripts/quiz-credit.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { OFFICIAL_EXAMS, officialCredit } from "../src/lib/quizPdf.ts";

test("公式の回は、回の名前と厚労省のページのURLを返す", () => {
  const c = officialCredit(61);
  assert.equal(c.title, "第61回理学療法士国家試験の問題及び正答");
  assert.match(c.url, /^https:\/\/www\.mhlw\.go\.jp\/.+\.html$/);
  for (const e of OFFICIAL_EXAMS) assert.match(officialCredit(e.exam_no).url, /^https:\/\/www\.mhlw\.go\.jp\//, String(e.exam_no));
});

test("AI作成の問題（9000番台）には、厚労省の出典を出さない", () => {
  for (const n of [9001, 9002, 9003]) assert.equal(officialCredit(n), null, String(n));
});

test("一覧にない回は、URLを作らずに出さない", () => {
  assert.equal(officialCredit(40), null);
});
