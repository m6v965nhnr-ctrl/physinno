"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { getAnonId } from "@/lib/anonId";
import { notify } from "@/lib/notify";

type Props = { examNo: number; session: "am" | "pm"; no: number };

// 過去問1問ごとの「いいね」（ログイン不要・端末ごとのIDで重複だけ防ぐ）と「保存」（ログイン必須）
export default function QuestionActions({ examNo, session, no }: Props) {
  const [likes, setLikes] = useState(0);
  const [liked, setLiked] = useState(false);
  const [saved, setSaved] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [busyLike, setBusyLike] = useState(false);
  const [busySave, setBusySave] = useState(false);

  useEffect(() => {
    let off = false;
    (async () => {
      const anonId = getAnonId();
      const [{ data: likeRows }, { data: { session: authSession } }] = await Promise.all([
        supabase.rpc("quiz_public_like_status", { p_exam: examNo, p_session: session, p_no: no, p_anon_id: anonId }),
        supabase.auth.getSession(),
      ]);
      if (off) return;
      const row = (likeRows ?? [])[0] as { liked: boolean; likes: number } | undefined;
      setLiked(!!row?.liked);
      setLikes(row?.likes ?? 0);
      setLoggedIn(!!authSession);

      if (authSession) {
        const { data: isSaved } = await supabase.rpc("quiz_public_is_saved", { p_exam: examNo, p_session: session, p_no: no });
        if (!off) setSaved(!!isSaved);
      }
    })();
    return () => { off = true; };
  }, [examNo, session, no]);

  async function toggleLike() {
    if (busyLike) return;
    setBusyLike(true);
    const { data } = await supabase.rpc("quiz_public_toggle_like", {
      p_exam: examNo, p_session: session, p_no: no, p_anon_id: getAnonId(),
    });
    const row = (data ?? [])[0] as { liked: boolean; likes: number } | undefined;
    if (row) { setLiked(row.liked); setLikes(row.likes); }
    setBusyLike(false);
  }

  async function toggleSave() {
    if (!loggedIn) { notify("保存には、登録とログインが必要です"); return; }
    if (busySave) return;
    setBusySave(true);
    const { data, error } = await supabase.rpc("quiz_public_toggle_save", { p_exam: examNo, p_session: session, p_no: no });
    if (!error) setSaved(!!data);
    setBusySave(false);
  }

  return (
    <div className="mt-4 flex items-center gap-2">
      <button
        type="button"
        onClick={toggleLike}
        aria-pressed={liked}
        disabled={busyLike}
        className={`flex items-center gap-1 rounded-full border px-4 py-2 text-sm font-medium ${liked ? "border-rose-300 bg-rose-50 text-rose-700" : "border-gray-200 bg-white text-gray-600"}`}
      >
        {liked ? "♥" : "♡"} いいね{likes > 0 ? ` ${likes}` : ""}
      </button>
      <button
        type="button"
        onClick={toggleSave}
        aria-pressed={saved}
        disabled={busySave}
        className={`flex items-center gap-1 rounded-full border px-4 py-2 text-sm font-medium ${saved ? "border-cyan-300 bg-cyan-50 text-cyan-700" : "border-gray-200 bg-white text-gray-600"}`}
      >
        {saved ? "保存済み" : "保存"}
      </button>
    </div>
  );
}
