"use client";

import { getLocalUser } from "@/lib/authUser";
import ProfileLink from "@/components/ProfileLink";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import type { AuthUser } from "@/lib/types";
import { ptName } from "@/lib/format";
import ReportButton from "@/components/ReportButton";
import { MedicalHistoryEntry, listPublicMedicalHistory } from "@/lib/medicalHistory";
import { LoadingScreen } from "@/components/states";
import { usePolling } from "@/lib/usePolling";
import Hideable from "@/components/Hideable";

type Message = {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  created_at: string;
};

type Profile = {
  full_name: string | null;
  profile_image: string | null;
};

export default function MessagePage() {
  const params = useParams();
  const router = useRouter();

  const id = params.id as string;

  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [medicalHistory, setMedicalHistory] = useState<MedicalHistoryEntry[]>([]);
  const [medicalHistoryOpen, setMedicalHistoryOpen] = useState(false);

  useEffect(() => {
    if (!id) return;

    let cancelled = false;

    async function start() {
      setLoading(true);

      const {
        data: { user },
      } = await getLocalUser();

      if (!user || cancelled) {
        setLoading(false);
        return;
      }

      setUser(user);

      const { data: profileData } = await supabase
        .from("pt_profiles")
        .select("full_name, profile_image")
        .eq("user_id", id)
        .maybeSingle();

      if (!cancelled && profileData) {
        setProfile(profileData);
      }

      const { data: conversationData, error: conversationError } =
        await supabase
          .from("conversations")
          .select("*")
          .or(
            `and(user1_id.eq.${user.id},user2_id.eq.${id}),and(user1_id.eq.${id},user2_id.eq.${user.id})`
          )
          .maybeSingle();


      let conversation = conversationData;

      if (!conversation) {
        const { data: newConversation, error: createError } =
          await supabase
            .from("conversations")
            .insert({
              user1_id: user.id,
              user2_id: id,
            })
            .select()
            .single();


        if (createError || !newConversation) {
          setLoading(false);
          return;
        }

        conversation = newConversation;
      }

      if (cancelled) return;

      setConversationId(conversation.id);

      const { data: messageData, error: messageError } = await supabase
        .from("messages")
        .select("*")
        .eq("conversation_id", conversation.id)
        .order("created_at", {
          ascending: true,
        });


      if (!cancelled && messageData) {
        setMessages(messageData);
      }

      // 相手が公開設定した病歴・持病を取得する。medical_history側のRLSが
      // 「公開かつ閲覧者がPTかつ相手本人からメッセージが届いている会話がある」
      // 場合だけに絞るため、そのまま問い合わせれば十分（該当がなければ空配列）。
      // 会話が確定してから取得するのは、相手からの最初のメッセージで見えるようになるため
      const history = await listPublicMedicalHistory(id);
      if (!cancelled) setMedicalHistory(history);

      setLoading(false);

      // このスレッドを開いた時点で既読にする
      await supabase.rpc("mark_conversation_read", {
        p_conversation_id: conversation.id,
      });
    }

    start();

    return () => {
      cancelled = true;
    };
  }, [id]);

  // 新着は、画面が見えている間、数秒おきに取りに行く（Realtimeの接続を使わない）
  usePolling(
    async () => {
      if (!conversationId) return;
      const last = messages[messages.length - 1]?.created_at;
      let query = supabase
        .from("messages")
        .select("*")
        .eq("conversation_id", conversationId)
        .order("created_at", { ascending: true });
      if (last) query = query.gte("created_at", last);
      const { data } = await query;
      const fresh = ((data ?? []) as Message[]).filter((m) => !messages.some((x) => x.id === m.id));
      if (fresh.length === 0) return;

      setMessages((current) => [...current, ...fresh.filter((m) => !current.some((x) => x.id === m.id))]);

      // 開いている間に届いたメッセージも既読にする
      supabase.rpc("mark_conversation_read", { p_conversation_id: conversationId });

      // 相手から最初のメッセージが届いた時点で、公開された病歴が見えるようになる
      if (fresh.some((m) => m.sender_id === id)) {
        listPublicMedicalHistory(id).then(setMedicalHistory);
      }
    },
    4000,
    !!conversationId
  );

  async function sendMessage() {
    if (!user || !conversationId || !content.trim() || sending) {
      return;
    }

    setSending(true);

    const text = content.trim();

    const { data, error } = await supabase
      .from("messages")
      .insert({
        conversation_id: conversationId,
        sender_id: user.id,
        content: text,
      })
      .select()
      .single();


    if (!error && data) {
      setMessages((current) => {
        if (current.some((message) => message.id === data.id)) {
          return current;
        }

        return [...current, data];
      });

      setContent("");
    }

    setSending(false);
  }

  function formatTime(dateString: string) {
    return new Date(dateString).toLocaleTimeString("ja-JP", {
      timeZone: "Asia/Tokyo",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  if (loading) {
    return (
      <LoadingScreen />
    );
  }

  return (
    <main className="min-h-screen bg-[#fafafa] pb-32">
      <header className="sticky top-0 z-40 border-b border-gray-100 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center gap-4 px-5 py-4">
          <Link
            href="/messages"
            className="flex h-9 w-9 items-center justify-center rounded-full text-xl text-gray-500 transition hover:bg-gray-100 hover:text-black"
          >
            ←
          </Link>

          <ProfileLink userId={id} name={profile?.full_name} className="shrink-0">
            {profile?.profile_image ? (
              <img loading="lazy" decoding="async"
                src={profile.profile_image}
                alt={profile.full_name || "プロフィール"}
                className="h-10 w-10 rounded-full object-cover"
              />
            ) : (
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-100 text-xs text-gray-400">
                PT
              </div>
            )}
          </ProfileLink>

          <div>
            <p className="text-sm font-semibold text-gray-900">
              {ptName(profile?.full_name)}
            </p>

            <p className="text-xs text-gray-400">メッセージ</p>
          </div>
        </div>
      </header>

      {medicalHistory.length > 0 && (
        <div className="mx-auto max-w-2xl px-4 pt-4">
          <div className="rounded-2xl border border-gray-100 bg-white p-4">
            <button
              onClick={() => setMedicalHistoryOpen((v) => !v)}
              className="flex w-full items-center justify-between text-left"
            >
              <span className="text-sm font-semibold text-gray-900">
                🏥 相手が公開している病歴・持病（{medicalHistory.length}件）
              </span>
              <span className="text-gray-400">
                {medicalHistoryOpen ? "▲" : "▼"}
              </span>
            </button>

            {medicalHistoryOpen && (
              <div className="mt-3 space-y-2">
                {medicalHistory.map((entry) => (
                  <div key={entry.id} className="rounded-xl bg-gray-50 px-3 py-2.5">
                    <p className="text-sm font-medium text-gray-900">
                      {entry.condition_name}
                    </p>
                    {entry.memo && (
                      <p className="mt-0.5 text-xs text-gray-500">{entry.memo}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <div className="mx-auto max-w-2xl px-4 py-6">
        {messages.length === 0 ? (
          <div className="flex min-h-[50vh] items-center justify-center">
            <p className="text-sm text-gray-400">
              まだメッセージはありません
            </p>
          </div>
        ) : (
          <div className="space-y-1">
            {messages.map((message, index) => {
              const mine = message.sender_id === user?.id;

              const previousMessage =
                index > 0 ? messages[index - 1] : null;

              const previousMine =
                previousMessage?.sender_id === message.sender_id;

              const showIcon = !previousMessage || !previousMine;

              return (
                <Hideable key={message.id} type="message" id={message.id}>
                  <div
                    className={`flex items-end gap-2 ${
                      mine ? "justify-end" : "justify-start"
                    }`}
                  >
                    {!mine && (
                      <div className="w-8 shrink-0">
                        {showIcon && (
                          <ProfileLink userId={id} name={profile?.full_name}>
                            {profile?.profile_image ? (
                              <img loading="lazy" decoding="async"
                                src={profile.profile_image}
                                alt={profile.full_name || "PT"}
                                className="h-8 w-8 rounded-full object-cover"
                              />
                            ) : (
                              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-200 text-[9px] text-gray-500">
                                PT
                              </div>
                            )}
                          </ProfileLink>
                        )}
                      </div>
                    )}

                    <div
                      className={`flex max-w-[75%] flex-col ${
                        mine ? "items-end" : "items-start"
                      }`}
                    >
                      <div
                        className={`rounded-2xl px-4 py-2.5 text-sm leading-6 ${
                          mine
                            ? "rounded-br-md bg-white text-black border border-gray-200"
                            : "rounded-bl-md bg-black text-white"
                        }`}
                      >
                        {message.content}
                      </div>

                      <span className="mt-0.5 flex items-center gap-2 px-1 text-[9px] text-gray-400">
                        {formatTime(message.created_at)}
                        {!mine && (
                          <ReportButton
                            targetType="message"
                            targetId={message.id}
                            authorId={message.sender_id}
                            className="text-[10px]"
                          />
                        )}
                      </span>
                    </div>
                  </div>
                </Hideable>
              );
            })}
          </div>
        )}
      </div>

      <div className="above-nav fixed bottom-24 left-0 right-0 z-30 border-t border-gray-100 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center gap-2 px-4 py-3">
          <input aria-label="メッセージを入力…"
            type="text"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                sendMessage();
              }
            }}
            placeholder="メッセージを入力…"
            className="min-w-0 flex-1 rounded-full border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm outline-none focus:border-gray-400"
          />

          <button
            onClick={sendMessage}
            disabled={sending || !content.trim()}
            className="rounded-full bg-black px-5 py-2.5 text-sm font-medium text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {sending ? "送信中…" : "送信"}
          </button>
        </div>
      </div>
    </main>
  );
}