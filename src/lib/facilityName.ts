// 施設名の比べ方・探し方。登録名には「医療法人社団桜会　小林病院」のように空白が入ることがある
export const squash = (s: string) => s.replace(/[\s　]/g, "");

// 空白で区切った言葉は、すべてを含むものを探す。
// ただし、どれも2文字以下なら分けない（検索の索引は3文字からで、分けると約14.6万件を全部調べて時間切れになる）
export function nameWords(keyword: string): string[] {
  const words = keyword.replace(/[%,]/g, " ").split(/[\s　]+/).filter(Boolean);
  return words.length > 1 && !words.some((w) => w.length >= 3) ? [words.join("")] : words;
}

// 法人名から続けて入力して見つからないとき用: 最後の「会」より後ろ（施設名の部分）を返す
export function facilityPart(keyword: string): string | null {
  const k = squash(keyword);
  const i = k.lastIndexOf("会", k.length - 4); // 後ろに3文字以上残る位置まで
  const tail = i >= 0 ? k.slice(i + 1) : "";
  return tail.length >= 3 ? tail : null;
}
