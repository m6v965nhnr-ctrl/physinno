#!/usr/bin/env python3
"""柔道整復師・あん摩マッサージ指圧師・はり師きゅう師の解説ページを、
別リポジトリ（kokushi-sanshikaku、読み取り専用）の content/guide/<license>/ から取り込む。
src/content/kokushi-guide/<license>/<回>-<am|pm>-<開始>-<終了>.json を作る（既存の分は上書き、消えた分はそのまま残る）。
図（figures）は public/kokushi-guide/<license>/<回>/ に webp でコピーする（build_page.py と同じ変換）。
使い方: python3 -I scripts/kokushi-guide/import_other_licenses.py
"""
import glob
import json
import os
import sys

from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SRC_REPO = os.environ.get("SANSHIKAKU_REPO", os.path.expanduser("~/Projects/kokushi-sanshikaku"))
LICENSES = ["judo", "anma", "harikyu"]


def convert_question(q, prof, exam, ses):
    out = {
        "no": q["no"],
        "stem": q["stem"],
        "choices": q["choices"],
        "answer": q["answer"],
        "explanation": {
            "conclusion": q["explanation"]["conclusion"],
            "choices": q["explanation"]["choices"],
            "key_points": q["explanation"]["keyPoints"],
        },
        "related_knowledge": q.get("relatedKnowledge", []),
        "sources": q["sources"],
        "status": q["status"],
    }
    if q.get("topicTags"):
        out["topic_tags"] = q["topicTags"]
    if q.get("vignette"):
        out["intro"] = q["vignette"]
    if q.get("choicesInImage"):
        out["choices_in_image"] = True
    if q.get("trap"):
        out["trap"] = q["trap"]
    if q.get("memoryTip"):
        out["memory_tip"] = q["memoryTip"]
    if q.get("excluded"):
        out["excluded"] = q["excluded"]
    figs = []
    for src_path in q.get("figures", []):
        rel = src_path.lstrip("/")
        src = os.path.join(SRC_REPO, "public", rel)
        if not os.path.exists(src):
            print(f"  警告: 問{q['no']} の図が見つからない: {src}")
            continue
        name = f"{ses}-q{q['no']}-{len(figs) + 1}.webp"
        figs.append((src, name))
    if figs:
        out["figures"] = [f"/kokushi-guide/{prof}/{exam}/{nm}" for _, nm in figs]
    out["_figs"] = figs
    return out


def convert_page(page):
    prof = page["license"]
    exam = page["round"]
    ses = page["session"]
    questions = [convert_question(q, prof, exam, ses) for q in page["questions"]]
    out = {
        "prof": prof,
        "exam": exam,
        "session": ses,
        "from": page["from"],
        "to": page["to"],
        "checked_on": page["checkedOn"],
        "source_url": page["sourceAnswerUrl"],
        "questions": [{k: v for k, v in q.items() if k != "_figs"} for q in questions],
    }
    if page.get("sourceQuestionUrls"):
        out["source_question_urls"] = page["sourceQuestionUrls"]
    return out, questions


def main():
    if not os.path.isdir(SRC_REPO):
        print(f"取り込み元が見つからない: {SRC_REPO}")
        return 1
    for lic in LICENSES:
        src_dir = os.path.join(SRC_REPO, "content", "guide", lic)
        files = sorted(glob.glob(os.path.join(src_dir, "*.json")))
        if not files:
            print(f"{lic}: ソースなし（{src_dir}）")
            continue
        dst_dir = os.path.join(ROOT, "src", "content", "kokushi-guide", lic)
        os.makedirs(dst_dir, exist_ok=True)
        written = 0
        for f in files:
            page = json.load(open(f, encoding="utf-8"))
            out, questions = convert_page(page)
            figdir = os.path.join(ROOT, "public", "kokushi-guide", lic, str(page["round"]))
            for q in questions:
                for src, nm in q["_figs"]:
                    os.makedirs(figdir, exist_ok=True)
                    dst = os.path.join(figdir, nm)
                    if not os.path.exists(dst):
                        im = Image.open(src).convert("RGB")
                        if im.width > 1100:
                            im = im.resize((1100, round(im.height * 1100 / im.width)))
                        im.save(dst, "WEBP", quality=85)
            name = f"{out['exam']}-{out['session']}-{out['from']}-{out['to']}.json"
            json.dump(out, open(os.path.join(dst_dir, name), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
            written += 1
        print(f"{lic}: {written} ページを書き込み（{dst_dir}）")
    return 0


if __name__ == "__main__":
    sys.exit(main())
