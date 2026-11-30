// iPhoneアプリの中だけの画面の違い。何も送信しない。
//   node scripts/native-ui.test.mjs [URL]   省略時は http://localhost:3000
// アプリのふりは window.CapacitorCustomPlatform（@capacitor/core の判定が読む）
import { chromium } from "playwright-core";

const BASE = (process.argv[2] || "http://localhost:3000").replace(/\/$/, "");
let failed = 0;
const check = (name, ok, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : `  ${detail}`}`);
  if (!ok) failed++;
};

const browser = await chromium.launch({ channel: "chrome" });
async function open(path, native) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  if (native) await context.addInitScript(() => { window.CapacitorCustomPlatform = { name: "ios" }; });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(BASE + path, { waitUntil: "networkidle" });
  await page.waitForTimeout(1200);
  const info = {
    url: new URL(page.url()).pathname,
    registerLink: await page.locator('a[href="/register"]').count(),
    radios: await page.getByRole("radiogroup", { name: "アカウントの種類" }).getByRole("radio").count(),
    year: await page.getByLabel(/卒業予定（3月卒業の年）/).count(),
    school: await page.locator("#field-school, #field-org-name").count(),
    text: await page.locator("body").innerText(),
    errors,
  };
  await context.close();
  return info;
}

try {
  const loginApp = await open("/login", true);
  check("アプリ: ログインに「新規登録」がある", loginApp.registerLink > 0 && loginApp.text.includes("新規登録"));
  const loginWeb = await open("/login", false);
  check("ブラウザ: ログインは今のまま（登録のリンクなし）", loginWeb.registerLink === 0);

  for (const path of ["/register", "/register?type=teacher", "/register?type=org"]) {
    const a = await open(path, true);
    check(`アプリ: ${path} は学生だけ`, a.radios === 0 && a.year === 1 && a.school === 0 && a.text.includes("学生の方の登録です"), JSON.stringify({ radios: a.radios, year: a.year, school: a.school }));
    check(`アプリ: ${path} でエラーがない`, a.errors.length === 0, a.errors[0]);
  }
  const regWeb = await open("/register", false);
  check("ブラウザ: /register は4種類から選ぶ（今のまま）", regWeb.radios === 4, String(regWeb.radios));

  // 通知の部品がないアプリ（古い版）で新しいWebが開いても、設定の欄は出ず、エラーもない
  const noticeApp = await open("/notifications", true);
  if (noticeApp.url !== "/notifications") console.log(`SKIP  /notifications はログインが必要（${noticeApp.url} に移った）`);
  else {
    check("アプリ（通知の部品なし）: 「今日の10問」の欄が出ない", !noticeApp.text.includes("今日の10問"));
    check("アプリ（通知の部品なし）: エラーがない", noticeApp.errors.length === 0, noticeApp.errors[0]);
  }

  const siteApp = await open("/kuchikomi/register", true);
  check("アプリ: /kuchikomi/register は /register に移る", siteApp.url === "/register", siteApp.url);
  const siteWeb = await open("/kuchikomi/register", false);
  check("ブラウザ: /kuchikomi/register は移らない", siteWeb.url === "/kuchikomi/register", siteWeb.url);
} finally {
  await browser.close();
}
console.log(failed ? `${failed}件 失敗` : "すべて成功");
process.exit(failed ? 1 : 0);
