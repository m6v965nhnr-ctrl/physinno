import type { GuideSite } from "@/components/paper-search/PaperSiteFrame";
import { SITES, siteRegisterHref } from "@/lib/standaloneSites";

export const NINTEI_SITE: GuideSite = {
  brand: SITES.nintei.brand,
  brandShort: "資格チェックリスト", // スマホのヘッダーは幅が足りないので、「リハ職の」を省く
  href: "/nintei",
  register: siteRegisterHref(SITES.nintei),
  blurb: "が運営しています。アカウントはアプリと共通で、1つのアカウントで使えます。協会の公式のサービスではありません。",
  audience: "理学療法士・作業療法士・言語聴覚士",
  links: [],
  footerLinks: [
    { href: "/nintei", label: "資格チェックリスト" },
    { href: "/certified-pt", label: "認定理学療法士" },
    { href: "/nintei/guide/specialist-pt", label: "専門理学療法士" },
    { href: "/nintei/guide/registered-pt", label: "登録理学療法士" },
    { href: "/nintei/guide/certified-ot", label: "認定作業療法士" },
    { href: "/nintei/guide/specialist-ot", label: "専門作業療法士" },
    { href: "/nintei/guide/registered-ot", label: "登録作業療法士" },
    { href: "/nintei/guide/certified-st", label: "認定言語聴覚士" },
    { href: "/paper-search", label: "論文検索" },
    { href: "/kuchikomi", label: "リハ職の本音" },
    { href: "/contact", label: "お問い合わせ" },
    { href: "/terms", label: "利用規約" },
    { href: "/privacy", label: "プライバシーポリシー" },
  ],
  note: "条件は、制度の改定で変わります。申請の前に、必ず協会の最新の案内を確かめてください。",
};
