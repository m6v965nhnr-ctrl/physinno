import { ADSENSE_CLIENT, ADS_ENABLED } from "@/lib/ads";

export const dynamic = "force-static";

// アドセンスの、広告枠の持ち主の確認用ファイル。ID が未設定のときは、返さない
export function GET() {
  if (!ADS_ENABLED) return new Response("Not found", { status: 404 });
  return new Response(`google.com, ${ADSENSE_CLIENT.replace("ca-", "")}, DIRECT, f08c47fec0942fa0\n`, { headers: { "content-type": "text/plain; charset=utf-8" } });
}
