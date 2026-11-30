import StandaloneRedirect from "@/components/StandaloneRedirect";

// ホーム画面のアイコンから開いたときの入口。ログイン状態を見て、最初の画面かログイン画面へ送る
// JSの読み込みを待たず、HTMLだけでロゴが出るように(サーバーコンポーネントのまま)
export default function StartPage() {
  return (
    // 背景は、ロゴ画像の背景と同じ色（四角い枠が見えないように）。端は、ぼかして なじませる
    <main className="flex min-h-dvh items-center justify-center bg-[#051226]">
      <StandaloneRedirect always />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icons/relight-512.png" alt="Re:light" width={512} height={512} fetchPriority="high" className="animate-logo-pop h-auto w-[78vw] max-w-[360px] [mask-image:radial-gradient(circle,#000_60%,transparent_72%)]" />
      <span role="status" className="sr-only">読み込み中</span>
    </main>
  );
}
