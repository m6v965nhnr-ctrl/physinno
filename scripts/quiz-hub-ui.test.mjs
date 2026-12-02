// 一問一答のトップ（/study）の画面の確認。偽のログインと偽の応答を使う（本物のデータベースは呼ばない）。
//   node scripts/quiz-hub-ui.test.mjs [URL]   省略時は http://localhost:3000
import { chromium } from "playwright-core";

const BASE = (process.argv[2] || "http://localhost:3000").replace(/\/$/, "");
const user = { id: "00000000-0000-4000-8000-000000000002", aud: "authenticated", role: "authenticated", email: "ui-test@example.com", user_metadata: {}, app_metadata: {}, created_at: "2026-01-01T00:00:00Z" };
const session = { access_token: "ui-test-token", refresh_token: "ui-test-refresh", token_type: "bearer", expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user };

let failed = 0;
const check = (name, ok, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : `  ${detail}`}`);
  if (!ok) failed++;
};

// 偽の応答。records: false = 記録が1件もない利用者
function rpcData(name, records) {
  switch (name) {
    case "quiz_access_state": return { required: false, has_access: true };
    case "quiz_list_units": return [
      { id: "anatomy", name: "解剖学", field: "基礎医学", sort: 1, total: 100, answered: records ? 5 : 0, correct: records ? 3 : 0 },
      { id: "pt_geriatric", name: "老年期の理学療法", field: "理学療法治療学", sort: 2, total: 25, answered: 0, correct: 0 },
    ];
    case "quiz_list_exams": return [{ exam_no: 61, total: 200, answered: records ? 7 : 0, correct: records ? 4 : 0 }];
    case "quiz_mode_counts": return [{ all_count: 4000, unanswered: 4000, wrong: records ? 3 : 0, bookmarked: 0 }];
    case "quiz_streak": return [{ streak: 0, done_today: false }];
    case "quiz_overall_progress": return [{ total: 4000, answered: records ? 12 : 0, correct: records ? 7 : 0 }];
    case "quiz_review_units": return records ? [
      { id: "anatomy", name: "解剖学", field: "基礎医学", sort: 1, wrong: 2 },
      { id: "pt_geriatric", name: "老年期の理学療法", field: "理学療法治療学", sort: 2, wrong: 1 },
    ] : [];
    default: return [];
  }
}

const browser = await chromium.launch({ channel: "chrome" });

async function open(records) {
  const context = await browser.newContext({ viewport: { width: 390, height: 900 } });
  await context.addInitScript((s) => localStorage.setItem("sb-lfpbrdwfzxdmdayudxxn-auth-token", JSON.stringify(s)), session);
  await context.route(/supabase\.co\//, async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.includes("/auth/v1/user")) return route.fulfill({ json: user });
    // 種類・名前・学校名・初期設定済みを、まとめて返す（初期設定の画面へ飛ばされないため）。.maybeSingle も、配列で返す
    if (/\/rest\/v1\/(users|pt_profiles|student_profiles)$/.test(url.pathname)) {
      return route.fulfill({ json: [{ account_type: "student", full_name: "テスト", school_name: "テスト大学", onboarded_at: "2026-01-01T00:00:00Z" }] });
    }
    const m = /\/rest\/v1\/rpc\/(\w+)/.exec(url.pathname);
    if (m) return route.fulfill({ json: rpcData(m[1], records) });
    return route.fulfill({ json: [] });
  });
  const page = await context.newPage();
  await page.goto(`${BASE}/study`, { waitUntil: "networkidle" });
  await page.getByText("🎯 一問一答").first().waitFor({ timeout: 15000 }).catch(() => {});
  return { page, context };
}

try {
  // 記録がある利用者
  {
    const { page, context } = await open(true);
    check("/study が開く（偽のログインで通る）", (await page.getByText("🎯 一問一答").count()) > 0, page.url());
    check("「出題の設定」のカードがない", (await page.locator('[aria-label="出題の設定"]').count()) === 0);
    const unitHref = await page.locator('a[href*="unit=anatomy"]').first().getAttribute("href").catch(() => null);
    check("科目のリンクが、おまかせ・最後まで・番号順", !!unitHref && /mode=auto/.test(unitHref) && /n=0/.test(unitHref) && /order=seq/.test(unitHref), String(unitHref));
    await page.getByRole("tab", { name: "回" }).click();
    const examHref = await page.locator('a[href*="exam=61"]').first().getAttribute("href").catch(() => null);
    check("回のリンクが、おまかせ・最後まで・番号順", !!examHref && /mode=auto/.test(examHref) && /n=0/.test(examHref) && /order=seq/.test(examHref), String(examHref));
    const tile = page.getByRole("button", { name: /復習/ });
    check("復習のタイルがボタンで、数が出る", (await tile.count()) > 0 && /3問/.test((await tile.first().innerText().catch(() => "")) ), "");
    if ((await tile.count()) > 0) {
      await tile.first().click();
      const dialog = page.getByRole("dialog");
      await dialog.waitFor({ timeout: 5000 }).catch(() => {});
      check("復習を押すと、選ぶ画面が開く", await dialog.isVisible().catch(() => false));
      const mixed = await dialog.locator('a[href*="mode=wrong"]:not([href*="unit="])').first().getAttribute("href").catch(() => null);
      check("「ごちゃ混ぜ」は、復習・最後まで・ランダム", !!mixed && /n=0/.test(mixed) && /order=random/.test(mixed), String(mixed));
      const byUnit = await dialog.locator('a[href*="mode=wrong"][href*="unit=anatomy"]').first().getAttribute("href").catch(() => null);
      check("「科目ごと」は、間違いのある科目が並び、番号順", !!byUnit && /order=seq/.test(byUnit), String(byUnit));
      check("科目ごとの行に、問題数が出る", /2問/.test(await dialog.innerText().catch(() => "")));
      await page.keyboard.press("Escape");
      await page.waitForTimeout(300);
      check("Escape で閉じる", !(await dialog.isVisible().catch(() => false)));
    }
    await context.close();
  }
  // 記録が1件もない利用者
  {
    const { page, context } = await open(false);
    const text = await page.locator("body").innerText();
    check("記録がなくても、NaN や Infinity が出ない", !/NaN|Infinity/.test(text));
    check("復習のタイルは「まだなし」", /復習[\s\S]{0,20}まだなし/.test(text));
    check("復習のタイルは、押せない（ボタンでない）", (await page.getByRole("button", { name: /復習/ }).count()) === 0);
    await context.close();
  }
} finally {
  await browser.close();
}
console.log(failed ? `${failed}件 失敗` : "すべて成功");
process.exit(failed ? 1 : 0);
