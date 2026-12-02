"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { HOSPITAL_COLUMNS } from "@/lib/hospitalColumns";
import { listCitiesByPrefecture } from "@/lib/hospitals";
import { FACILITY_CATEGORIES, typesOf } from "@/lib/facilityTypes";
import { PREFECTURES } from "@/lib/prefectures";
import { facilityPart, nameWords } from "@/lib/facilityName";
import AddFacility from "@/components/kuchikomi/AddFacility";
import { HOSPITAL_TYPE, KIND_EVENT, listReviewedHospitals, type ReviewedHospital } from "@/lib/kuchikomi";
import { INPUT_CLASS, PRIMARY_BUTTON_CLASS, chipClass } from "@/lib/ui";
import StarRating from "@/components/StarRating";

type Row = { id: string; name: string; prefecture: string | null; city: string | null; facility_type: string | null };
type Mode = "name" | "filter";

const BUTTON = `${PRIMARY_BUTTON_CLASS} whitespace-nowrap bg-relight-gradient disabled:opacity-60`;

// 施設を探す。「名前で探す」と「条件で絞って探す」を、ボタンで、同じ画面の中で切り替える。
// 口コミのある施設には、件数と平均点を出す（read: 施設の口コミページへ／write: 口コミの投稿画面へ）
export default function FacilitySearch({ mode: linkMode = "read" }: { mode?: "read" | "write" }) {
  const [mode, setMode] = useState<Mode>("name");
  const [keyword, setKeyword] = useState("");
  const [prefecture, setPrefecture] = useState("");
  const [city, setCity] = useState("");
  const [cityOptions, setCityOptions] = useState<string[]>([]);
  const [category, setCategory] = useState("");
  const [ftype, setFtype] = useState("");
  const [reviewedOnly, setReviewedOnly] = useState(false);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [reviewed, setReviewed] = useState<ReviewedHospital[]>([]);

  // 口コミのある施設（件数・平均点の表示と、「口コミのある施設だけ」の絞り込みに使う）
  useEffect(() => {
    listReviewedHospitals(1000).then(setReviewed);
  }, []);
  const reviewedMap = useMemo(() => new Map(reviewed.map((r) => [r.id, r])), [reviewed]);

  // 都道府県を選んだら、その県にある市区町村を出す
  useEffect(() => {
    let alive = true;
    setCity("");
    if (!prefecture) {
      setCityOptions([]);
      return;
    }
    listCitiesByPrefecture(prefecture).then((c) => {
      if (alive) setCityOptions(c);
    });
    return () => {
      alive = false;
    };
  }, [prefecture]);

  type Cond = { mode: Mode; keyword: string; prefecture: string; city: string; category: string; ftype: string; reviewedOnly: boolean };
  const matchCategory = (c: Cond, t: string | null) =>
    !c.category ||
    (c.ftype === HOSPITAL_TYPE ? !t : c.ftype ? t === c.ftype : typesOf(c.category).includes(t ?? "") || (c.category === "病院・医療機関" && !t));

  async function exec(c: Cond) {
    const kw = c.mode === "name" ? c.keyword.trim() : "";
    const hasCondition = c.mode === "name" ? !!(kw || c.prefecture) : !!(c.prefecture || c.city || c.category || c.ftype || c.reviewedOnly);
    if (!hasCondition) return;
    setFailed(false);

    // 口コミのある施設だけ: 口コミの一覧から、条件で絞る
    if (c.mode === "filter" && c.reviewedOnly) {
      setRows(reviewed.filter((h) => (!c.prefecture || h.prefecture === c.prefecture) && (!c.city || h.city === c.city) && matchCategory(c, h.facility_type)));
      return;
    }

    setBusy(true);
    const query = (words: string[]) => {
      let q = supabase
        .from("hospitals")
        .select(HOSPITAL_COLUMNS)
        .order("facility_type", { ascending: true, nullsFirst: true })
        .order("name")
        .limit(30);
      for (const w of words) q = q.ilike("name", `%${w}%`);
      if (c.prefecture) q = q.eq("prefecture", c.prefecture);
      if (c.mode === "filter") {
        if (c.city) q = q.eq("city", c.city);
        if (c.category) q = q.eq("facility_category", c.category);
        if (c.category && c.ftype === HOSPITAL_TYPE) q = q.is("facility_type", null);
        else if (c.category && c.ftype) q = q.eq("facility_type", c.ftype);
      }
      return q;
    };
    const run = async (words: string[]) => {
      const r = await query(words);
      // 冷えているときの一時的な失敗は、1回だけ、やり直す
      return r.error ? await query(words) : r;
    };
    let { data, error } = await run(nameWords(kw));
    // 法人名から続けて入力した場合（登録名の途中に空白がある）は、施設名の部分で、もう一度探す
    const tail = !error && !data?.length ? facilityPart(kw) : null;
    if (tail) ({ data, error } = await run([tail]));
    setBusy(false);
    if (error) {
      setFailed(true);
      return;
    }
    setRows((data ?? []) as unknown as Row[]);
  }

  function search(e: React.FormEvent) {
    e.preventDefault();
    exec({ mode, keyword, prefecture, city, category, ftype, reviewedOnly });
  }

  // 「探せる施設の種類」のボタンから: 条件の画面に切り替えて、その種類で、すぐ検索する
  const execRef = useRef(exec);
  execRef.current = exec;
  useEffect(() => {
    const onKind = (e: Event) => {
      const { category: cat, type } = (e as CustomEvent<{ category: string; type: string }>).detail;
      setMode("filter");
      setKeyword("");
      setPrefecture("");
      setCity("");
      setCategory(cat);
      setFtype(type);
      setReviewedOnly(false);
      setRows(null);
      execRef.current({ mode: "filter", keyword: "", prefecture: "", city: "", category: cat, ftype: type, reviewedOnly: false });
    };
    window.addEventListener(KIND_EVENT, onKind);
    return () => window.removeEventListener(KIND_EVENT, onKind);
  }, []);

  function switchMode(m: Mode) {
    setMode(m);
    setRows(null);
    setFailed(false);
  }

  return (
    <div id="facility-search" className="scroll-mt-16">
      <div role="tablist" aria-label="探し方" className="flex gap-2">
        {([["name", "名前で探す"], ["filter", "条件で絞って探す"]] as const).map(([m, label]) => (
          <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => switchMode(m)} className={`${chipClass(mode === m)} px-4 py-2 text-sm`}>
            {label}
          </button>
        ))}
      </div>

      <form onSubmit={search} className="mt-3">
        {mode === "name" ? (
          <div className="grid gap-2 sm:grid-cols-[1fr_10rem_6.5rem]">
            <input value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="施設名（例: 〇〇病院）" aria-label="施設名" className={INPUT_CLASS} />
            <select value={prefecture} onChange={(e) => setPrefecture(e.target.value)} aria-label="都道府県" className={INPUT_CLASS}>
              <option value="">都道府県</option>
              {PREFECTURES.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
            <button type="submit" disabled={busy} className={BUTTON}>{busy ? "検索中…" : "探す"}</button>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="grid gap-2 sm:grid-cols-2">
              <select value={prefecture} onChange={(e) => setPrefecture(e.target.value)} aria-label="都道府県" className={INPUT_CLASS}>
                <option value="">都道府県：すべて</option>
                {PREFECTURES.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
              <select value={city} onChange={(e) => setCity(e.target.value)} disabled={!prefecture || cityOptions.length === 0} aria-label="市区町村" className={INPUT_CLASS}>
                <option value="">{prefecture ? "市区町村：すべて" : "市区町村（先に都道府県を選ぶ）"}</option>
                {cityOptions.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <select value={category} onChange={(e) => { setCategory(e.target.value); setFtype(""); }} aria-label="施設の分類" className={INPUT_CLASS}>
                <option value="">施設の分類：すべて</option>
                {FACILITY_CATEGORIES.map((c) => (
                  <option key={c.category} value={c.category}>{c.category}</option>
                ))}
              </select>
              <select value={ftype} onChange={(e) => setFtype(e.target.value)} disabled={!category} aria-label="施設の種類" className={INPUT_CLASS}>
                <option value="">{category ? "施設の種類：すべて" : "施設の種類（先に分類を選ぶ）"}</option>
                {category === "病院・医療機関" && <option value={HOSPITAL_TYPE}>病院</option>}
                {typesOf(category).map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <label className="flex items-center gap-2 px-1 text-sm text-gray-700">
              <input type="checkbox" checked={reviewedOnly} onChange={(e) => setReviewedOnly(e.target.checked)} />
              口コミのある施設だけ
            </label>
            <button type="submit" disabled={busy} className={`${BUTTON} sm:w-40`}>{busy ? "検索中…" : "この条件で探す"}</button>
          </div>
        )}
      </form>

      {linkMode === "read" && (
        <Link href="/kuchikomi/write" className="mt-3 block rounded-full border-2 border-teal-600 bg-white px-4 py-3 text-center text-sm font-bold text-teal-800 transition hover:bg-teal-50">
          約1分で、簡単に口コミを書く →
        </Link>
      )}

      {failed && <p role="alert" className="mt-3 text-sm text-red-600">検索できませんでした。もう一度お試しください。</p>}
      {rows && rows.length === 0 && <p className="mt-3 text-sm text-gray-600">見つかりませんでした。条件を変えて、もう一度お試しください。</p>}
      {rows && rows.length > 0 && (
        <ul className="mt-3 space-y-2">
          {rows.map((h) => {
            const rv = reviewedMap.get(h.id);
            return (
              <li key={h.id}>
                <Link href={linkMode === "write" ? `/kuchikomi/${h.id}/write` : `/kuchikomi/${h.id}`} className="block rounded-2xl border border-gray-200 bg-white px-4 py-3 transition hover:border-gray-400">
                  <span className="block text-sm font-semibold text-gray-900">{h.name}</span>
                  <span className="mt-0.5 block text-xs text-gray-500">{[h.prefecture, h.city].filter(Boolean).join(" ")}{h.facility_type ? ` ・ ${h.facility_type}` : ""}</span>
                  {rv && (
                    <span className="mt-1.5 flex items-center gap-1.5 text-xs text-gray-700">
                      {rv.avg_overall != null && <StarRating score={rv.avg_overall} className="text-sm" />}
                      <span>口コミ {rv.review_count}件{rv.avg_overall != null ? ` ・ ${rv.avg_overall.toFixed(1)} / 10` : ""}</span>
                    </span>
                  )}
                  {linkMode === "write" && <span className="mt-1 block text-xs font-semibold text-gray-900">この施設の口コミを書く →</span>}
                </Link>
              </li>
            );
          })}
          {rows.length >= 30 && <li className="px-1 text-xs text-gray-500">上位30件を表示しています。条件を絞ると、見つけやすくなります。</li>}
        </ul>
      )}
      {/* 書く画面で、探したあと: 見つからない人が、そこでやめないように */}
      {linkMode === "write" && rows && <AddFacility initialName={mode === "name" ? keyword : ""} initialPrefecture={prefecture} />}
      {linkMode === "read" && rows && rows.length === 0 && (
        <p className="mt-2 text-sm text-gray-600">
          職場が見つからない場合は、<Link href="/kuchikomi/write" className="font-bold underline">口コミを書く画面</Link>から追加できます。
        </p>
      )}
    </div>
  );
}
