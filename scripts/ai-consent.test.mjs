// scripts/ai-consent.test.mjs  node --test scripts/ai-consent.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { hasConsentMeta } from "../src/lib/aiConsentCheck.ts";

test("同意の記録があるときだけ true", () => {
  assert.equal(hasConsentMeta({ ai_consent_at: "2026-11-30T00:00:00Z" }), true);
  for (const m of [undefined, null, {}, { ai_consent_at: null }, { ai_consent_at: "" }, { ai_consent_at: true }]) {
    assert.equal(hasConsentMeta(m), false, JSON.stringify(m));
  }
});
