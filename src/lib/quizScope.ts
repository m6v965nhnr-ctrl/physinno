// 答え合わせを、どの記録に入れるか。画面の指定（URL）から決める。ほかを読み込まないので、node --test で確かめられる。
//  - "unit" / "exam": 科目・回の％に入る　- "review": 復習の中の解答（復習の入れ物から出るのは、ここで正解したときだけ）
//  - null: 全体の記録だけ（キーワード・保存・範囲なし・課題）
export type AnswerScope = "unit" | "exam" | "review" | null;

export function answerScope(p: { mode: string; unit: string | null; exam: number | null; assignment: string | null; keyword: unknown }): AnswerScope {
  if (p.assignment) return null;
  // キーワードで解いたあとの「間違えた問題だけ、復習する」も、復習の中の解答（キーワード検索そのものは、全体の記録だけ）
  if (p.mode === "wrong") return "review";
  if (p.keyword) return null;
  if (p.unit) return "unit";
  if (p.exam !== null) return "exam";
  return null;
}
