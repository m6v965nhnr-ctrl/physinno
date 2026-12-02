// 同じ施設の2つのページ（アプリ側 /hospitals/[id]・リハ職の本音 /kuchikomi/[id]）のうち、検索エンジンに「本命」と伝えるのを、本音にする。
// 検索の流入を急に減らさないよう、まず IDの最初の1文字が 0〜3 の施設（約4分の1）だけで試す。
// 結果（Search Console で、/hospitals/[0-3]… と /kuchikomi/[0-3]… を、残りと比べる）を見て広げる。全部にするなら true を返す。
export const PREFER_KUCHIKOMI = (id: string): boolean => /^[0-3]/i.test(id);
