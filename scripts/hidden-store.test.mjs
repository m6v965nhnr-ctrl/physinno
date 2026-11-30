// 「表示しない」の一覧の持ち方。node --test scripts/hidden-store.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { createHiddenStore } from "../src/lib/hiddenStore.ts";

const tick = () => new Promise((r) => setTimeout(r, 0));

test("読み込み前は隠さない。読めたら隠し、知らせる", async () => {
  const s = createHiddenStore(async () => ["post:1"]);
  let calls = 0;
  s.subscribe(() => calls++);
  assert.equal(s.has("post:1"), false);
  await tick();
  assert.equal(s.has("post:1"), true);
  assert.equal(s.has("post:2"), false);
  assert.equal(calls, 1);
});

test("読めなくても、何も隠さず、エラーを外に出さない", async () => {
  const s = createHiddenStore(async () => { throw new Error("offline"); });
  s.subscribe(() => {});
  await tick();
  assert.equal(s.has("post:1"), false);
});

test("何度つないでも、読み込みは1回", async () => {
  let loads = 0;
  const s = createHiddenStore(async () => { loads++; return []; });
  s.subscribe(() => {});
  s.subscribe(() => {});
  await tick();
  s.subscribe(() => {});
  assert.equal(loads, 1);
});

test("足すと、すぐに隠れる。読み込み中に足した分も残る", async () => {
  const s = createHiddenStore(async () => ["post:1"]);
  s.subscribe(() => {});
  s.add("post:9");
  assert.equal(s.has("post:9"), true);
  await tick();
  assert.equal(s.has("post:9"), true);
  assert.equal(s.has("post:1"), true);
});

test("ログインし直すと読み直す。前の人の読み込みは捨てる", async () => {
  let user = "a";
  const s = createHiddenStore(async () => { const u = user; await tick(); return [`post:${u}`]; });
  s.subscribe(() => {});
  user = "b";
  s.reset();
  await tick();
  await tick();
  assert.equal(s.has("post:a"), false);
  assert.equal(s.has("post:b"), true);
});
