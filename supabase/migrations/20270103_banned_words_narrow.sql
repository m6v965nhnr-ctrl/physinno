-- 禁止語の一覧を、ふつうの文や医療の言葉に当たらないように絞る。
--  - 'きちがい' は 行きちがい・聞きちがい に、'ガイジ' は 外耳（ガイジ）・ガイジン に、'死ね' は 死ねない・死ねば に当たるため外す
--  - 'キチガイ'（カタカナ）は残す。'死ね' は、命令の形（死ねよ・死ねや）だけにする（'氏ね' は残る）
delete from public.banned_words where word in ('きちがい', 'ガイジ', '死ね');
insert into public.banned_words (word) values ('死ねよ'), ('死ねや') on conflict do nothing;
