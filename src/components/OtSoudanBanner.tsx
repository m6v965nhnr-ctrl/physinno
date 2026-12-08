import Image from "next/image";
import Link from "next/link";

// でぐちのOT相談室への案内バナー（各サイトのトップに1つ）。
// でぐちさんから届いた画像（public/ot-soudan/banner.jpg）をそのまま使い、カード全体を1つのリンクにしている
// （LINEボタンの場所だけを切り出すと、画面幅ごとにズレるため、全体を透明なボタンにする方式を採った）。
// 本体は幅を抑えて小さく出し、左右の余白は画像の角の色に近いグラデーションで埋める
// （ぼかした画像を敷くと「ぼやけ」て見えるため、単色寄りのグラデーションにしている）。
// リンクに utm_ の印を付ける。アクセス集計は utm_ だけ残すので、どのバナーから来たかが、ページの閲覧数で分かる。
export type OtSoudanBannerFrom = "top" | "home" | "paper" | "kuchikomi" | "nintei";

export default function OtSoudanBanner({ from, className = "" }: { from: OtSoudanBannerFrom; className?: string }) {
  return (
    <Link
      href={`/ot-soudan?utm_source=banner-${from}&utm_medium=web&utm_campaign=ot-soudan`}
      aria-label="でぐちのOT相談室を見る"
      className={`relative block overflow-hidden rounded-2xl bg-gradient-to-r from-[#fcead6] via-[#fdf3e6] to-[#fbe0cc] transition hover:opacity-90 active:opacity-80 ${className}`}
    >
      <Image
        src="/ot-soudan/banner.jpg"
        alt="現役OT・OT学生のための でぐちのOT相談室。LINEチャットで気軽に相談、1週間の無料モニターあり"
        width={1080}
        height={608}
        className="relative z-10 mx-auto block h-auto w-4/5 sm:w-full sm:max-w-[400px]"
      />
    </Link>
  );
}
