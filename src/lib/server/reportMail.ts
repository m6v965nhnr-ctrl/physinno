// 通報が届いたことを運営に知らせるメールの本文。通報の詳しい内容・通報した人は入れない。
type Labels = { target: Record<string, string>; reason: Record<string, string> };

// 一覧にある値だけを出す（外から来た文字を、そのままメールに書かない）
const label = (map: Record<string, string>, key: string) => (Object.hasOwn(map, key) ? map[key] : "不明");

export function reportMailLines(targetType: string, reason: string, labels: Labels, siteUrl: string): string[] {
  return [
    "通報が届きました。24時間を目安に確認してください。",
    "",
    `種類: ${label(labels.target, targetType)}`,
    `理由: ${label(labels.reason, reason)}`,
    "",
    `${siteUrl}/admin`,
    "（内容は、管理画面で確認できます）",
  ];
}
