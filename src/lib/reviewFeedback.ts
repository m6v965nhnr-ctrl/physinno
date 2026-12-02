import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { notify } from "@/lib/notify";

// 口コミの「参考になった」と、閲覧数。
// - 参考になった: 人数は、ログインなしでも読める。押せるのは、ログイン中の人（自分の口コミには押せない）
// - 閲覧数: 口コミ一覧を開いたとき、同じブラウザでは1日1回だけ数える（だれが読んだかは、残さない）
export type HelpfulState = Record<string, { n: number; marked: boolean }>;

const todayKey = () => new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10); // 日本の日付

export function useReviewFeedback(ids: string[], active: boolean) {
  const [state, setState] = useState<HelpfulState>({});
  const key = ids.join(",");
  const busy = useRef(new Set<string>());

  useEffect(() => {
    if (ids.length === 0) return;
    let live = true;
    supabase.rpc("get_review_helpful", { p_ids: ids.slice(0, 50) }).then(({ data }) => {
      if (!live || !data) return;
      setState(Object.fromEntries((data as { review_id: string; helpful: number; marked: boolean }[]).map((r) => [r.review_id, { n: Number(r.helpful), marked: r.marked }])));
    });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // 口コミの一覧が見えているときだけ、閲覧数を数える。同じ口コミは、同じブラウザで1日1回
  useEffect(() => {
    if (!active || ids.length === 0) return;
    const today = todayKey();
    const todo: string[] = [];
    try {
      for (const id of ids.slice(0, 20)) if (localStorage.getItem(`rv:${id}`) !== today) todo.push(id);
    } catch {
      return; // 保存できない環境では、数えない（毎回数えてしまうのを防ぐ）
    }
    if (todo.length === 0) return;
    supabase.rpc("record_review_views", { p_ids: todo }).then(({ error }) => {
      if (error) return;
      try { for (const id of todo) localStorage.setItem(`rv:${id}`, today); } catch { /* 保存できなくても、数えるのは済んでいる */ }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, key]);

  const toggle = useCallback(async (id: string) => {
    if (busy.current.has(id)) return;
    busy.current.add(id);
    const cur = state[id] ?? { n: 0, marked: false };
    setState((s) => ({ ...s, [id]: { n: Math.max(0, cur.n + (cur.marked ? -1 : 1)), marked: !cur.marked } })); // 先に画面を変える
    const { data, error } = await supabase.rpc("set_review_helpful", { p_review: id, p_on: !cur.marked });
    busy.current.delete(id);
    if (error) {
      setState((s) => ({ ...s, [id]: cur }));
      notify("操作できませんでした。ログインしているか確かめて、もう一度試してください");
      return;
    }
    setState((s) => ({ ...s, [id]: { n: Number(data), marked: !cur.marked } }));
  }, [state]);

  return { state, toggle };
}
