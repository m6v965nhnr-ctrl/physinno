"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { getLocalUser } from "@/lib/authUser";
import { askConfirm } from "@/lib/confirm";
import { notify } from "@/lib/notify";
import { createHospital } from "@/lib/hospitals";
import { supabase } from "@/lib/supabase";
import { FACILITY_CATEGORIES } from "@/lib/facilityTypes";
import { PREFECTURES } from "@/lib/prefectures";
import { squash } from "@/lib/facilityName";
import { INPUT_CLASS, PRIMARY_BUTTON_CLASS } from "@/lib/ui";

const HOSPITAL = "病院・医療機関|";

// 探しても見つからない施設を、その場で追加して、そのまま口コミを書く（ログインした人だけに出す）
export default function AddFacility({ initialName, initialPrefecture }: { initialName: string; initialPrefecture: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [prefecture, setPrefecture] = useState("");
  const [city, setCity] = useState("");
  const [kind, setKind] = useState(HOSPITAL);
  const [busy, setBusy] = useState(false);

  function start() {
    setName(initialName.trim());
    setPrefecture(initialPrefecture);
    setOpen(true);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const clean = name.trim();
    if (busy || squash(clean).length < 3 || !prefecture) return;
    setBusy(true);
    const { data } = await getLocalUser();
    if (!data.user) {
      router.push("/kuchikomi/login?next=%2Fkuchikomi%2Fwrite");
      return;
    }
    // 同じ名前の施設が同じ県にあれば、追加せずに、その施設へ進む（二重の登録を防ぐ）
    // 登録名は途中に空白が入ることがあるので、末尾の文字で候補を集めて、空白を無視して比べる
    const end = squash(clean).slice(-4).replace(/[%,]/g, " ");
    const found = await supabase.from("hospitals").select("id, name").eq("prefecture", prefecture).ilike("name", `%${end}%`).limit(1000);
    if (found.error) {
      setBusy(false);
      notify("確認できませんでした。もう一度お試しください");
      return;
    }
    const same = found.data.find((h) => squash(h.name as string) === squash(clean));
    if (same) {
      notify("この施設は登録されています。投稿の画面に進みます");
      router.push(`/kuchikomi/${same.id}/write`);
      return;
    }
    if (!(await askConfirm(`「${clean}」（${prefecture}）を追加します。施設の正式な名前で、まちがいないですか？追加した施設は、ほかの人にも表示されます。`, { okLabel: "追加する" }))) {
      setBusy(false);
      return;
    }
    const [category, type] = kind.split("|");
    const { hospital, error } = await createHospital({ name: clean, prefecture, city, facilityCategory: category, facilityType: type || undefined, createdBy: data.user.id });
    if (error || !hospital) {
      setBusy(false);
      notify(error?.includes("上限") ? "施設の追加は、1日5件までです。明日またお試しください" : "追加できませんでした。もう一度お試しください");
      return;
    }
    router.push(`/kuchikomi/${hospital.id}/write`);
  }

  if (!open) {
    return (
      <button type="button" onClick={start} className="mt-3 w-full rounded-2xl border border-dashed border-gray-400 bg-white px-4 py-3 text-sm font-semibold text-gray-800">
        ＋ 職場が見つからない場合は、追加して口コミを書く
      </button>
    );
  }

  return (
    <form onSubmit={submit} className="mt-3 space-y-2 rounded-2xl border border-gray-200 bg-white p-4">
      <h3 className="text-sm font-bold text-gray-900">施設を追加する</h3>
      <p className="text-xs leading-5 text-gray-600">先に、名前の一部（例：「小林病院」）でも検索してみてください。</p>
      <input aria-label="施設の正式な名前（必須）" placeholder="施設の正式な名前（必須）" maxLength={100} value={name} onChange={(e) => setName(e.target.value)} className={INPUT_CLASS} />
      <select aria-label="都道府県（必須）" value={prefecture} onChange={(e) => setPrefecture(e.target.value)} className={INPUT_CLASS}>
        <option value="">都道府県（必須）</option>
        {PREFECTURES.map((p) => (
          <option key={p} value={p}>{p}</option>
        ))}
      </select>
      <input aria-label="市区町村（任意）" placeholder="市区町村（任意）例：北見市" maxLength={40} value={city} onChange={(e) => setCity(e.target.value)} className={INPUT_CLASS} />
      <select aria-label="施設の種類" value={kind} onChange={(e) => setKind(e.target.value)} className={INPUT_CLASS}>
        <option value={HOSPITAL}>病院</option>
        {FACILITY_CATEGORIES.map((c) => (
          <optgroup key={c.category} label={c.category}>
            {c.types.map((t) => (
              <option key={t} value={`${c.category}|${t}`}>{t}</option>
            ))}
          </optgroup>
        ))}
      </select>
      <button type="submit" disabled={busy || squash(name).length < 3 || !prefecture} className={PRIMARY_BUTTON_CLASS}>{busy ? "確認中…" : "追加して口コミを書く"}</button>
      <button type="button" onClick={() => setOpen(false)} className="w-full text-xs text-gray-500 underline">閉じる</button>
    </form>
  );
}
