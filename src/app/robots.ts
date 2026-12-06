import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { KUCHIKOMI_SITEMAP_CHUNKS } from "@/lib/kuchikomiSitemap";

// 公開ページ（トップ・登録・PT検索とプロフィール・病院ページ・コラム・規約）だけを
// 検索対象にし、ログインが必要な画面（レビュー投稿・メッセージ等）は除外する
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      // SEO分析ツール・広告系の巡回は、検索の流入に関係なく、14.9万ページを巡回してCPU・転送量を使うので止める（検索エンジンは対象外）
      { userAgent: ["AhrefsBot", "SemrushBot", "MJ12bot", "DotBot", "BLEXBot", "DataForSeoBot", "PetalBot", "Bytespider", "MegaIndex", "serpstatbot"], disallow: "/" },
      {
      userAgent: "*",
      allow: [
        "/$",
        "/register",
        "/pts",
        "/pts/*",
        "/hospitals/*",
        "/jobs",
        "/jobs/*",
        "/columns",
        "/columns/*",
        "/kokushi",
        "/kokushi/*",
        "/schools",
        "/schools/*",
        "/paper-search",
        "/paper-search/*",
        "/certified-pt",
        "/certified-pt/*",
        "/nintei",
        "/nintei/*",
        "/ot-soudan",
        "/job-hunting",
        "/kuchikomi",
        "/kuchikomi/*",
        "/hospital-areas",
        "/hospital-areas/*",
        "/facility-areas",
        "/facility-areas/*",
        "/evidence-levels",
        "/terms",
        "/privacy",
      ],
      disallow: [
        "/login",
        "/forgot-password",
        "/reset-password",
        "/home",
        "/posts",
        "/pts/*/review",
        "/mypage",
        "/profile",
        "/messages",
        "/following",
        "/admin", "/org", "/scouts",
        "/student",
        "/groups",
        "/notifications",
        "/api",
        // 登録・ログインの「戻り先つき」URLと、施設ごとの投稿画面は、14.6万施設ぶんが探されるので止める（長い決まりが優先されるので、上の許可より強い）
        "/kuchikomi/*?next=",
        "/nintei/*?next=",
        "/paper-search/*?next=",
        "/kuchikomi/*/write",
        "/ot-soudan/stats",
      ],
      },
    ],
    // /sitemap.xml: 病院・クリニック（facility_category='病院・医療機関'）など。
    // /facilities/sitemap/*.xml: それ以外の施設（介護・訪問・障害福祉など、約13万件。5万URL上限のため分割）
    // shortcut: チャンク数は、facilities/sitemap.tsのMAX_FACILITIESに合わせて固定で書いている。
    // 現在は件数を絞っているため1個(0)のみ。MAX_FACILITIESを増やしたら、ここにも追記する
    // /kuchikomi/sitemap/0〜3.xml: 職場口コミサイト（リハ職の本音）の全施設ページ（種類ごとに4分割。数は kuchikomi/sitemap.ts の CHUNKS に合わせる）
    sitemap: [`${SITE_URL}/sitemap.xml`, `${SITE_URL}/facilities/sitemap/0.xml`, `${SITE_URL}/kokushi/sitemap.xml`, ...Array.from({ length: KUCHIKOMI_SITEMAP_CHUNKS }, (_, i) => i).map((i) => `${SITE_URL}/kuchikomi/sitemap/${i}.xml`)],
  };
}
