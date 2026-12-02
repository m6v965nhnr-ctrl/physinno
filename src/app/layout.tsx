import type { Metadata, Viewport } from "next";
import "./globals.css";
import AuthGuard from "@/components/AuthGuard";
import BottomNavWrapper from "@/components/BottomNavWrapper";
import Toaster from "@/components/Toaster";
import ConfirmHost from "@/components/ConfirmHost";
import ErrorReporter from "@/components/ErrorReporter";
import AdSlot from "@/components/AdSlot";
import { ADS_ENABLED, ADSENSE_CLIENT } from "@/lib/ads";
import AttributionCapture from "@/components/AttributionCapture";
import MetaPixel from "@/components/MetaPixel";
import InstallGuideDialog from "@/components/InstallGuideDialog";
import SiteAnalytics from "@/components/SiteAnalytics";
import UpdateNotifier from "@/components/UpdateNotifier";
import { SITE_DESCRIPTION, SITE_NAME, SITE_TITLE, SITE_URL } from "@/lib/site";
import NativeBridge from "@/components/NativeBridge";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_TITLE,
    template: `%s｜${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "ja_JP",
    url: "/",
    siteName: SITE_NAME,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
  // ホーム画面に追加したときの見え方（iPhone）
  icons: { apple: "/icons/relight-180.png" },
  appleWebApp: { capable: true, title: SITE_NAME, statusBarStyle: "default" },
  // Google Search Console の所有権確認（Vercelの環境変数に設定）
  verification: process.env.GOOGLE_SITE_VERIFICATION
    ? { google: process.env.GOOGLE_SITE_VERIFICATION }
    : undefined,
  // アドセンスの所有権確認（メタタグ方式）。スクリプトは画面の表示後に読み込むため、確認用に静的なタグも出す
  other: ADS_ENABLED ? { "google-adsense-account": ADSENSE_CLIENT } : undefined,
};

// ノッチ付き端末で下部ナビが隠れないよう viewport-fit=cover にし、safe-area を各所で考慮する
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#ffffff",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body className="flex min-h-dvh flex-col">
        <a href="#main-content" className="skip-link">
          本文へ移動
        </a>

        <div id="main-content" tabIndex={-1} className="flex-1 outline-none">
          <AuthGuard>{children}</AuthGuard>
        </div>

        <AdSlot />

        <BottomNavWrapper />
        <AttributionCapture />
        <MetaPixel />
        <SiteAnalytics />
        <Toaster />
        <ConfirmHost />
        <InstallGuideDialog />
        <ErrorReporter />
        <UpdateNotifier />
        <NativeBridge />
      </body>
    </html>
  );
}
