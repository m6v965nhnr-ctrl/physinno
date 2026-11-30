// 禁止語で断られたときに、理由を画面に出す。node --test scripts/banned-fetch.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { BANNED_WORD_MESSAGE, createBannedWordFetch } from "../src/lib/bannedFetch.ts";

const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

async function run(response) {
  const seen = [];
  const f = createBannedWordFetch(async () => response, (m) => seen.push(m));
  const res = await f("https://example.test/rest/v1/posts");
  return { seen, res };
}

test("禁止語の400は知らせる。応答の本文は、呼び出し元でも読める", async () => {
  const { seen, res } = await run(json(400, { code: "P0001", message: BANNED_WORD_MESSAGE }));
  assert.deepEqual(seen, [BANNED_WORD_MESSAGE]);
  assert.equal((await res.json()).message, BANNED_WORD_MESSAGE);
});

test("ほかの応答は何もしない（成功・別の400・JSONでない400）", async () => {
  for (const r of [json(200, { message: BANNED_WORD_MESSAGE }), json(400, { message: "bad" }), new Response("oops", { status: 400 }), json(400, null)]) {
    const { seen, res } = await run(r);
    assert.deepEqual(seen, []);
    assert.equal(res, r);
  }
});

test("画面側の文は、移行ファイルの文と同じ", async () => {
  const { readFileSync } = await import("node:fs");
  const sql = readFileSync(new URL("../supabase/migrations/20261230_banned_words.sql", import.meta.url), "utf8");
  assert.ok(sql.includes(`raise exception '${BANNED_WORD_MESSAGE}'`));
});
