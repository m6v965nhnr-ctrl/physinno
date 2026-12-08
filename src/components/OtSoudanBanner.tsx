import Image from "next/image";
import Link from "next/link";

// でぐちのOT相談室への案内バナー（各サイトのトップに1つ）。
// でぐちさんから届いた画像（public/ot-soudan/banner.jpg）をそのまま使い、カード全体を1つのリンクにしている
// （LINEボタンの場所だけを切り出すと、画面幅ごとにズレるため、全体を透明なボタンにする方式を採った）。
// PCの広い画面だと大きくなりすぎるので、本体は最大幅で止め、左右の余白は同じ画像をぼかして敷き詰める（単色だと、画像のグラデーションと色が合わない）。
// リンクに utm_ の印を付ける。アクセス集計は utm_ だけ残すので、どのバナーから来たかが、ページの閲覧数で分かる。
export type OtSoudanBannerFrom = "top" | "home" | "paper" | "kuchikomi" | "nintei";

export default function OtSoudanBanner({ from, className = "" }: { from: OtSoudanBannerFrom; className?: string }) {
  return (
    <Link
      href={`/ot-soudan?utm_source=banner-${from}&utm_medium=web&utm_campaign=ot-soudan`}
      aria-label="でぐちのOT相談室を見る"
      className={`relative block overflow-hidden rounded-2xl transition hover:opacity-90 active:opacity-80 ${className}`}
    >
      <Image src="/ot-soudan/banner.jpg" alt="" fill aria-hidden="true" className="scale-125 object-cover opacity-80 blur-2xl" />
      <Image
        src="/ot-soudan/banner.jpg"
        alt="現役OT・OT学生のための でぐちのOT相談室。LINEチャットで気軽に相談、1週間の無料モニターあり"
        width={1080}
        height={608}
        className="relative z-10 mx-auto h-auto w-full sm:max-w-2xl"
      />
    </Link>
  );
}
