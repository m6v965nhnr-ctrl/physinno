import assert from "node:assert/strict";

// localStorage の代わり（ブラウザの外で動かすため）
const store = new Map<string, string>();
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
} as Storage;

const { rememberInstallGuide, hasInstallGuide, clearInstallGuide, NO_GUIDE_PATH } = await import("../src/lib/installGuide.ts");

const T = 1_800_000_000_000;
assert.equal(hasInstallGuide(T), false, "目印がなければ出さない");
rememberInstallGuide(T);
assert.equal(hasInstallGuide(T + 1000), true, "直後は出す");
assert.equal(hasInstallGuide(T + 5 * 3600_000), true, "6時間以内は出す");
assert.equal(hasInstallGuide(T + 6 * 3600_000), false, "6時間たったら出さない");
assert.equal(hasInstallGuide(T - 1000), false, "未来の目印は無効");
clearInstallGuide();
assert.equal(hasInstallGuide(T + 1000), false, "消したら出さない");

for (const p of ["/login", "/register", "/setup", "/forgot-password", "/kuchikomi/login", "/nintei/register", "/paper-search/login"]) assert.ok(NO_GUIDE_PATH.test(p), p);
for (const p of ["/pts", "/mypage", "/home", "/kuchikomi", "/kuchikomi/mypage", "/nintei/mypage", "/loginx"]) assert.ok(!NO_GUIDE_PATH.test(p), p);
console.log("install guide: ok");
