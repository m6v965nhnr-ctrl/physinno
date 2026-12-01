import { officialCredit } from "@/lib/quizPdf";

// 公式の問題の下に出す出典。加工したことを書き、国が作ったように見せない
export default function QuizSource({ examNo, className = "" }: { examNo: number; className?: string }) {
  const credit = officialCredit(examNo);
  if (!credit) return null;
  return (
    <p className={`text-[11px] leading-5 text-gray-500 ${className}`}>
      出典：厚生労働省ホームページ「
      <a href={credit.url} target="_blank" rel="noopener noreferrer" className="underline">
        {credit.title}
      </a>
      」を加工して作成（問題の整形と単元の分類をしています。解説は厚生労働省が作ったものではありません）
    </p>
  );
}
