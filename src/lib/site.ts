// サイト全体で使うSEO用の基本情報
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
  "https://relight-1wet.vercel.app";

export const SITE_NAME = "Re:light";

export const SITE_TITLE = "Re:light（リライト）｜PT・OT・ST・学生のための症例共有・論文検索・病院情報コミュニティ";

export const SITE_DESCRIPTION =
  "Re:lightは理学療法士（PT）・作業療法士（OT）・言語聴覚士（ST）のためのコミュニティアプリです。PubMedなど8サイトを横断する論文検索とAIモード、全国の研修・学会情報、全国の病院情報と職場環境の口コミは、PT・OT・STみんなで使えます。PTは、症例の共有・相談やPT同士のつながりも。PT・OT・STをめざす学生は、実習・就活・国試をサポートする機能が使えます。一般の方は、地域や専門分野からPTを探せます。";
