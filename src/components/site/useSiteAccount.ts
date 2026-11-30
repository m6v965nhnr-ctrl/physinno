"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { SITES, type SiteKey } from "@/lib/standaloneSites";

// ヘッダーに出す、アカウントの行き先。登録前は「ログイン」、ログイン中は「マイページ」
export default function useSiteAccount(siteKey: SiteKey) {
  const [loggedIn, setLoggedIn] = useState(false);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setLoggedIn(!!data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, session) => setLoggedIn(!!session));
    return () => data.subscription.unsubscribe();
  }, []);
  const base = SITES[siteKey].base;
  return loggedIn ? { href: `${base}/mypage`, label: "マイページ" } : { href: `${base}/login`, label: "ログイン" };
}
