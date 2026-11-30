// 通報を運営に知らせるメールの本文。node --test scripts/report-mail.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { reportMailLines } from "../src/lib/server/reportMail.ts";

const labels = { target: { post: "投稿" }, reason: { spam: "宣伝・勧誘・スパム" } };

test("種類・理由・管理画面の場所・目安の時間が入る", () => {
  const text = reportMailLines("post", "spam", labels, "https://example.test").join("\n");
  for (const part of ["投稿", "宣伝・勧誘・スパム", "https://example.test/admin", "24時間"]) assert.ok(text.includes(part), part);
});

test("一覧にない値は、そのまま書かずに「不明」にする", () => {
  for (const bad of ["", "constructor", "toString", "post\nhttps://evil.test"]) {
    const text = reportMailLines(bad, bad, labels, "https://example.test").join("\n");
    assert.ok(text.includes("種類: 不明"), bad);
    assert.ok(text.includes("理由: 不明"), bad);
    assert.ok(!text.includes("evil"), bad);
    assert.ok(!text.includes("native code"), bad);
  }
});
