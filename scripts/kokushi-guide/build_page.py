#!/usr/bin/env python3
"""国試解説ページ1つ（5問）を作る。
使い方: python3 -I build_page.py <作業フォルダ>   （中に input.json と out.json、img/ がある）
出力: src/content/kokushi-guide/<prof>/<回>-<am|pm>-<開始>-<終了>.json と、public/kokushi-guide/<prof>/<回>/ の図（webp）
out.json は執筆担当の出力（questions[{no, topic_tags, explanation, trap, memory_tip, related_knowledge, sources, status, hold_reason}]）。
検査に通らなければ、何も書かずに、理由を表示して終了コード1で終わる。
"""
import datetime, json, os, sys
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
BANNED = ["明日へブログ", "asitahe", "PTカコモン", "OTカコモン", "コクシメイク", "kokushimake", "フィジスタ", "Sixty_valley", "オッター医学図譜"]  # 解説の本文には、競合サイト名を書かない（出典欄はOK）
BODY_KEYS = ["conclusion", "why", "key_points", "trap", "memory_tip", "note"]


def body_text(q):
    t = [q["explanation"]["conclusion"], *q["explanation"]["key_points"], q.get("trap", ""), q.get("memory_tip", "")]
    t += [c["why"] for c in q["explanation"]["choices"]]
    t += [r["topic"] + r["note"] for r in q.get("related_knowledge", [])]
    return "\n".join(t)


def main(d):
    inp = json.load(open(os.path.join(d, "input.json")))
    out = json.load(open(os.path.join(d, "out.json")))
    errs = []
    prof, exam, ses, fr, to = inp["prof"], inp["exam"], inp["session"], inp["from"], inp["to"]
    o_by = {q["no"]: q for q in out["questions"]}
    qs = []
    for s in inp["questions"]:
        n = s["no"]
        o = o_by.get(n)
        if o is None:
            errs.append(f"問{n}: out.json にない")
            continue
        if o.get("official_answer") != s["official_answer"]:
            errs.append(f"問{n}: 正答が input（{s['official_answer']}）と違う（{o.get('official_answer')}）")
        e = o["explanation"]
        if not s.get("excluded") and o["status"] == "verified":
            if len(e["choices"]) != len(s["choices"]):
                errs.append(f"問{n}: 選択肢ごとの解説が {len(e['choices'])} 個（選択肢は {len(s['choices'])} 個）")
            ok = sorted(c["n"] for c in e["choices"] if c["verdict"] == "○")
            if ok != sorted(s["official_answer"]):
                errs.append(f"問{n}: ○の選択肢 {ok} が正答 {s['official_answer']} と合わない")
            if not o.get("related_knowledge"):
                errs.append(f"問{n}: 周辺知識がない")
            if not o.get("sources"):
                errs.append(f"問{n}: 出典がない")
        bt = body_text(o)
        for w in BANNED:
            if w in bt:
                errs.append(f"問{n}: 解説の本文に競合サイト名「{w}」がある")
        if not o.get("sources"):
            o["sources"] = []
        figs = []
        for i, f in enumerate(s.get("figures", []), 1):
            src = os.path.join(d, f)
            if not os.path.exists(src):
                errs.append(f"問{n}: 図 {f} がない")
                continue
            name = f"{ses}-q{n}-{i}.webp"
            figs.append((src, name))
        q = {
            "no": n, "topic_tags": o.get("topic_tags", []), "stem": s["stem"], "choices": s["choices"],
            "answer": s["official_answer"], "explanation": e, "related_knowledge": [{k: r[k] for k in ("topic", "note", "reference") if k in r} for r in o.get("related_knowledge", [])],
            "sources": [{k: r[k] for k in ("url", "title", "kind")} for r in o["sources"]], "status": o["status"],
        }
        if s.get("intro"): q["intro"] = s["intro"]
        if s.get("choices_in_image"): q["choices_in_image"] = True
        if s.get("excluded"): q["excluded"] = s["excluded"]
        for k in ("trap", "memory_tip"):
            if o.get(k): q[k] = o[k]
        if figs: q["figures"] = [f"/kokushi-guide/{prof}/{exam}/{nm}" for _, nm in figs]
        q["_figs"] = figs
        qs.append(q)
    if errs:
        print("NG\n" + "\n".join(errs)); return 1
    if CHECK_ONLY:
        print("OK（検査のみ。書き込みなし）"); return 0
    figdir = os.path.join(ROOT, "public", "kokushi-guide", prof, str(exam))
    for q in qs:
        for src, nm in q.pop("_figs"):
            os.makedirs(figdir, exist_ok=True)
            im = Image.open(src).convert("RGB")
            if im.width > 1100:
                im = im.resize((1100, round(im.height * 1100 / im.width)))
            im.save(os.path.join(figdir, nm), "WEBP", quality=85)
    page = {"prof": prof, "exam": exam, "session": ses, "from": fr, "to": to, "checked_on": out.get("checked_on") or datetime.date.today().isoformat(), "source_url": inp["source_url"], "questions": qs}
    cdir = os.path.join(ROOT, "src", "content", "kokushi-guide", prof)
    os.makedirs(cdir, exist_ok=True)
    json.dump(page, open(os.path.join(cdir, f"{exam}-{ses}-{fr}-{to}.json"), "w"), ensure_ascii=False, indent=1)
    held = [q["no"] for q in qs if q["status"] != "verified"]
    print("OK" + (f"（保留: 問{held}）" if held else ""))
    return 0


CHECK_ONLY = "--check" in sys.argv  # 検査だけして、サイトのファイルは書かない（試作用）

if __name__ == "__main__":
    sys.exit(main([a for a in sys.argv[1:] if a != "--check"][0]))
