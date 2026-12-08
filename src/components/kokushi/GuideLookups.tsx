"use client";

import DiseaseLookup from "@/components/student/DiseaseLookup";
import MuscleLookup from "@/components/student/MuscleLookup";
import OrganLookup from "@/components/student/OrganLookup";
import TestLookup from "@/components/student/TestLookup";

// 問題・解説に出てくる疾患・検査・筋・臓器を、ページを離れずに、タップでその場で開く（一問一答と同じ部品）。
// 重い部品なので、「答えと解説を見る」を開いたときだけ読み込む（GuideQuestions から dynamic で）
export default function GuideLookups({ text }: { text: string }) {
  return (
    <>
      <DiseaseLookup text={text} />
      <TestLookup text={text} />
      <MuscleLookup text={text} />
      <OrganLookup text={text} />
    </>
  );
}
