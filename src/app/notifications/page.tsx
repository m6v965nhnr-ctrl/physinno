"use client";

import { getLocalUser } from "@/lib/authUser";
import ProfileLink from "@/components/ProfileLink";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { ptName } from "@/lib/format";
import EmailNotificationToggle from "@/components/EmailNotificationToggle";
import DailyQuizReminder from "@/components/DailyQuizReminder";

type NotificationType = "like" | "comment" | "follow" | "endorsement" | "answer" | "scout" | "scout_reply" | "profile_like" | "profile_comment" | "hospital_answer" | "workplace_question" | "review_helpful";

type NotificationRow = {
  id: string;
  actor_id: string | null;
  type: string;
  post_id: string | null;
  group_id: string | null;
  question_id?: string | null;
  hospital_id?: string | null;
  count?: number | null;
  is_read: boolean;
  created_at: string;
};

type ActorProfile = {
  id: string;
  user_id: string;
  full_name: string | null;
  profile_image: string | null;
};

type PostInfo = {
  id: string;
  title: string | null;
};

type GroupInfo = {
  id: string;
  name: string;
};

const TYPE_LABEL: Record<NotificationType, string> = {
  like: "さんがあなたの投稿にいいねしました",
  comment: "さんがあなたの投稿にコメントしました",
  follow: "さんがあなたをフォローしました",
  endorsement: "さんがあなたのスキルを推薦しました",
  answer: "さんがあなたの質問に回答しました",
  scout: "からスカウトのメッセージが届きました",
  scout_reply: "さんがスカウトに返信しました",
  profile_like: "さんがあなたのプロフィールにいいねしました",
  profile_comment: "さんがあなたのプロフィールに応援コメントしました",
  hospital_answer: "があなたの職場への質問に回答しました",
  workplace_question: "口コミを書いた職場に、質問が届いています",
  review_helpful: "あなたの口コミが、読んだ人の参考になりました",
};

const GROUP_TYPE_LABEL: Record<string, string> = {
  group_created: "を作成しました",
  group_joined: "に参加しました",
};

export default function NotificationsPage() {
  const router = useRouter();

  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [actors, setActors] = useState<Record<string, ActorProfile>>({});
  const [posts, setPosts] = useState<Record<string, PostInfo>>({});
  const [groups, setGroups] = useState<Record<string, GroupInfo>>({});
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);

    const {
      data: { user },
    } = await getLocalUser();

    if (!user) {
      setLoading(false);
      return;
    }

    const { data } = await supabase
      .from("notifications")
      .select("id, actor_id, type, post_id, group_id, question_id, hospital_id, count, is_read, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(50);

    const rows = (data || []) as NotificationRow[];
    setNotifications(rows);
    setLoading(false);

    const actorIds = Array.from(
      new Set(rows.map((n) => n.actor_id).filter(Boolean))
    ) as string[];

    if (actorIds.length > 0) {
      const { data: profileData } = await supabase
        .from("pt_profiles")
        .select("id, user_id, full_name, profile_image")
        .in("user_id", actorIds);

      const map: Record<string, ActorProfile> = {};
      (profileData || []).forEach((p) => {
        map[p.user_id] = p;
      });
      setActors(map);
    }

    const postIds = Array.from(
      new Set(rows.map((n) => n.post_id).filter(Boolean))
    ) as string[];

    if (postIds.length > 0) {
      const { data: postData } = await supabase
        .from("posts")
        .select("id, title")
        .in("id", postIds);

      const map: Record<string, PostInfo> = {};
      (postData || []).forEach((p) => {
        map[p.id] = p;
      });
      setPosts(map);
    }

    const groupIds = Array.from(
      new Set(rows.map((n) => n.group_id).filter(Boolean))
    ) as string[];

    if (groupIds.length > 0) {
      const { data: groupData } = await supabase
        .from("groups")
        .select("id, name")
        .in("id", groupIds);

      const map: Record<string, GroupInfo> = {};
      (groupData || []).forEach((g) => {
        map[g.id] = g;
      });
      setGroups(map);
    }

    const unreadIds = rows.filter((n) => !n.is_read).map((n) => n.id);
    if (unreadIds.length > 0) {
      await supabase
        .from("notifications")
        .update({ is_read: true })
        .in("id", unreadIds);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function handleBack() {
    if (window.history.length > 1) {
      router.back();
    } else {
      router.push("/home");
    }
  }

  return (
    <main className="min-h-screen bg-[#fafafa] pb-24">
      <header className="sticky top-0 z-40 flex items-center gap-3 border-b border-gray-100 bg-white/95 px-5 py-4 backdrop-blur">
        <button
          onClick={handleBack}
          className="text-sm text-gray-400 hover:text-gray-700"
        >
          ← 戻る
        </button>

        <h1 className="text-lg font-semibold text-gray-900">通知</h1>
      </header>

      <div className="mx-auto max-w-xl px-5 py-6">
        <EmailNotificationToggle />
        <DailyQuizReminder className="mb-4" />

        {loading && (
          <p className="text-center text-sm text-gray-400">読み込み中…</p>
        )}

        {!loading && notifications.length === 0 && (
          <p className="mt-10 text-center text-sm text-gray-400">
            まだ通知はありません
          </p>
        )}

        <div className="space-y-2">
          {notifications.map((n) => {
            const actor = n.actor_id ? actors[n.actor_id] : null;
            const name = ptName(actor?.full_name ?? null);
            const post = n.post_id ? posts[n.post_id] : null;
            const group = n.group_id ? groups[n.group_id] : null;
            const isGroupType = n.type === "group_created" || n.type === "group_joined";
            const isGraduated = n.type === "graduated";
            const isAnnouncement = n.type === "announcement_scouts";
            const label = isGroupType
              ? GROUP_TYPE_LABEL[n.type]
              : TYPE_LABEL[n.type as NotificationType] || "の通知";

            const body = (
              <div
                className={`flex items-center gap-3 rounded-2xl border px-4 py-3 ${
                  n.is_read
                    ? "border-gray-100 bg-white"
                    : "border-relight bg-cyan-50"
                }`}
              >
                <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full bg-gray-100">
                  {isGroupType || isAnnouncement ? (
                    <div className="flex h-full w-full items-center justify-center text-gray-300">
                      {isAnnouncement ? "📣" : "👥"}
                    </div>
                  ) : (
                    <ProfileLink userId={n.actor_id} name={actor?.full_name} nested className="block h-full w-full">
                      {actor?.profile_image ? (
                        <img
                          loading="lazy"
                          decoding="async"
                          src={actor.profile_image}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-gray-300">
                          👤
                        </div>
                      )}
                    </ProfileLink>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-sm text-gray-900">
                    {isAnnouncement ? (
                      <span className="font-medium">
                        スカウトを受け取れる設定になりました。「採用担当に伝える」ページで、内容の確認と、受け取らない設定（オフ）ができます
                      </span>
                    ) : isGraduated ? (
                      <span className="font-medium">
                        ご卒業おめでとうございます！アカウントがPTに切り替わりました。プロフィールを入力しましょう
                      </span>
                    ) : n.type === "workplace_question" ? (
                      // 質問した人は出さないので、名前を付けずに表示する
                      <span className="font-medium">{label}</span>
                    ) : n.type === "review_helpful" ? (
                      // 押した人は分からない（名前は付けない）。人数は、その職場のあなたの口コミへの合計
                      <span className="font-medium">{n.count && n.count > 0 ? `あなたの口コミが、${n.count}人の参考になりました` : label}</span>
                    ) : isGroupType ? (
                      <>
                        <span className="font-medium">
                          グループ「{group?.name ?? ""}」
                        </span>
                        {label}
                      </>
                    ) : (
                      <>
                        <span className="font-medium">{name}</span>
                        {label}
                      </>
                    )}
                  </p>
                  {post?.title && (
                    <p className="mt-0.5 truncate text-xs text-gray-400">
                      {post.title}
                    </p>
                  )}
                  <p className="mt-0.5 text-xs text-gray-400">
                    {n.created_at?.slice(0, 10)}
                  </p>
                </div>
              </div>
            );

            if (isAnnouncement) {
              return (
                <Link key={n.id} href="/mypage/appeal">
                  {body}
                </Link>
              );
            }

            if (isGraduated) {
              return (
                <Link key={n.id} href="/mypage/edit?welcome=1">
                  {body}
                </Link>
              );
            }

            if (n.type === "review_helpful" && n.hospital_id) {
              return (
                <Link key={n.id} href={`/hospitals/${n.hospital_id}?tab=reviews`}>
                  {body}
                </Link>
              );
            }

            if ((n.type === "hospital_answer" || n.type === "workplace_question") && n.hospital_id) {
              return (
                <Link key={n.id} href={`/hospitals/${n.hospital_id}?tab=questions`}>
                  {body}
                </Link>
              );
            }

            if (n.type === "answer" && n.question_id) {
              return (
                <Link key={n.id} href={`/student/questions/${n.question_id}`}>
                  {body}
                </Link>
              );
            }

            if (n.type === "scout" || n.type === "scout_reply") {
              return (
                <Link key={n.id} href="/scouts">
                  {body}
                </Link>
              );
            }

            if (n.type === "profile_like" || n.type === "profile_comment") {
              return (
                <Link key={n.id} href="/mypage">
                  {body}
                </Link>
              );
            }

            if ((n.type === "follow" || n.type === "endorsement") && actor) {
              return (
                <Link key={n.id} href={`/pts/${actor.id}`}>
                  {body}
                </Link>
              );
            }

            if (isGroupType && n.group_id) {
              return (
                <Link key={n.id} href={`/groups/${n.group_id}`}>
                  {body}
                </Link>
              );
            }

            if (n.post_id) {
              return (
                <Link key={n.id} href={`/posts/${n.post_id}`}>
                  {body}
                </Link>
              );
            }

            return <div key={n.id}>{body}</div>;
          })}
        </div>
      </div>
    </main>
  );
}
