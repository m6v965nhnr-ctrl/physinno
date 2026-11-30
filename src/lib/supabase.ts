import { createClient } from "@supabase/supabase-js";
import { createBannedWordFetch } from "@/lib/bannedFetch";
import { notify } from "@/lib/notify";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(
  supabaseUrl,
  supabaseKey,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
    global: {
      // fetch は、呼ぶときに参照する（テストや拡張が差し替えた fetch も使われる）
      fetch: createBannedWordFetch((input, init) => fetch(input, init), (message) =>
        // 画面ごとの「投稿できませんでした」より後に出して、理由が残るようにする
        setTimeout(() => notify(message, "error"), 300)
      ),
    },
  }
);
