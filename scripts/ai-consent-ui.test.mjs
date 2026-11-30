// AIの同意の画面の動き（偽のログインと偽の応答を使う。データベースもAIも呼ばない）
//   node scripts/ai-consent-ui.test.mjs [URL]   省略時は http://localhost:3000
import { chromium } from "playwright-core";

const BASE = (process.argv[2] || "http://localhost:3000").replace(/\/$/, "");
const user = { id: "00000000-0000-4000-8000-000000000001", aud: "authenticated", role: "authenticated", email: "ui-test@example.com", user_metadata: {}, app_metadata: {}, created_at: "2026-01-01T00:00:00Z" };
const session = { access_token: "ui-test-token", refresh_token: "ui-test-refresh", token_type: "bearer", expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user };

let failed = 0;
const check = (name, ok) => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}`);
  if (!ok) failed++;
};

const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage();
const sent = [];
await page.addInitScript((s) => localStorage.setItem("sb-lfpbrdwfzxdmdayudxxn-auth-token", JSON.stringify(s)), session);
await page.route(/supabase\.co\//, async (route) => {
  const url = route.request().url();
  if (url.includes("/auth/v1/user")) {
    if (route.request().method() === "PUT") Object.assign(user.user_metadata, route.request().postDataJSON()?.data ?? {});
    return route.fulfill({ json: user });
  }
  return route.fulfill({ json: [] });
});
await page.route(/\/api\//, async (route) => {
  const path = new URL(route.request().url()).pathname;
  if (path === "/api/papers/ai") sent.push(path);
  return route.fulfill({ json: path === "/api/papers/ai" ? { query: "stroke gait", answer: null } : { results: [], sites: [] } });
});

try {
  await page.goto(`${BASE}/paper-search`, { waitUntil: "networkidle" });
  await page.getByRole("tab", { name: /AIモード/ }).first().click();
  const input = page.getByLabel("AIモードで論文を検索");
  await input.fill("脳卒中の歩行練習");
  await input.press("Enter");
  const agree = page.getByRole("button", { name: "同意して使う" });
  await agree.waitFor({ timeout: 8000 }).catch(() => {});
  check("送る前に同意の画面が出る", await agree.isVisible());
  if (await agree.isVisible()) {
    await page.getByRole("button", { name: "キャンセル" }).click();
    await page.waitForTimeout(1500);
    check("断ると、AIに何も送らない", sent.length === 0);
    check("断っても、入力した文が残る", (await input.inputValue()) === "脳卒中の歩行練習");
    await input.press("Enter");
    await agree.click();
    await page.waitForTimeout(2500);
    check("同意すると、AIに送る", sent.length > 0);
    check("同意が記録される", typeof user.user_metadata.ai_consent_at === "string");
  } else {
    console.log(`      （同意の画面が出ないまま、AIへの通信が ${sent.length} 回）`);
  }
} finally {
  await browser.close();
}
console.log(failed ? `${failed}件 失敗` : "すべて成功");
process.exit(failed ? 1 : 0);
