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

test("キーワードで解いたあとの復習（間違いだけ）も、復習として数える", () => {
  assert.equal(answerScope({ ...base, mode: "wrong", keyword: { keyword: "糖尿病" } }), "review");
  assert.equal(answerScope({ ...base, mode: "wrong", assignment: "a1" }), null);
});

test("課題・キーワード・範囲なしは、科目・回に入れない", () => {
  assert.equal(answerScope({ ...base, unit: "anatomy", assignment: "a1" }), null);
  assert.equal(answerScope({ ...base, unit: "anatomy", keyword: { keyword: "x" } }), null);
  assert.equal(answerScope(base), null);
  assert.equal(answerScope({ ...base, mode: "bookmarked" }), null);
});
