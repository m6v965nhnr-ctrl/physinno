// 同じ場所(IP)からの、短時間の使いすぎを止める（サーバー1台の中だけで数える簡易な制限）
const hits = new Map<string, number[]>();

export function clientIp(request: Request) {
  const fwd = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return fwd || request.headers.get("x-real-ip") || "unknown";
}

export function overIpLimit(key: string, perMinute: number, perHour: number, now = Date.now()) {
  const list = (hits.get(key) ?? []).filter((t) => now - t < 3600_000);
  const lastMinute = list.filter((t) => now - t < 60_000).length;
  list.push(now);
  hits.set(key, list);
  if (hits.size > 5000) {
    for (const [k, v] of hits) if (!v.some((t) => now - t < 3600_000)) hits.delete(k);
  }
  return lastMinute >= perMinute || list.length > perHour;
}
