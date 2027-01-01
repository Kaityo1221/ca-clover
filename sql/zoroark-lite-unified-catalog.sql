-- Set the transaction-local zoroark.seed_admin to an existing ADMIN profile UUID before execution.
INSERT INTO public.zoroark_topic_candidates(pair_key,a,b,common,difference,level,status,submitted_by,published_by,published_at)
SELECT least(lower(a),lower(b))||'|'||greatest(lower(a),lower(b)),a,b,common,difference,level,'published',current_setting('zoroark.seed_admin')::uuid,current_setting('zoroark.seed_admin')::uuid,now() FROM (VALUES
('e01','easy','デデンネ','エモンガ','小型のでんきタイプ','エモンガはひこうタイプを持つ'),
('e02','easy','ピカチュウ','ライチュウ','でんきタイプでほおに電気袋がある','ライチュウはピカチュウの進化形'),
('e03','easy','ピチュー','ピカチュウ','黄色系のでんきタイプ','ピチューはベイビィポケモン'),
('e04','easy','ロコン','アローラロコン','キツネの姿で尾を持つ','通常のロコンはほのお、アローラはこおりタイプ'),
('e05','easy','サンド','アローラサンド','丸まることができる','アローラはこおり・はがねタイプ'),
('e06','easy','ディグダ','アローラディグダ','地面から顔を出す','アローラははがねタイプを持つ'),
('e07','easy','ニャース','アローラニャース','猫の姿で額に小判がある','アローラはあくタイプ'),
('e08','easy','ポニータ','ガラルポニータ','馬のような姿','通常はほのお、ガラルはエスパータイプ'),
('e09','easy','ゾロア','ヒスイゾロア','キツネのような姿で化ける','ヒスイはノーマル・ゴーストタイプ'),
('e10','easy','ナッシー','アローラナッシー','ヤシの木を連想させる外見','アローラは非常に首が長い'),
('e11','easy','コラッタ','アローラコラッタ','ネズミに似た小型ポケモン','アローラはあくタイプを持つ'),
('e12','easy','バリヤード','ガラルバリヤード','人型で手を使う','ガラルはこおり・エスパータイプ'),
('m01','normal','ガーディ','ヒスイガーディ','犬の姿のほのおタイプ','ヒスイはほのお・いわタイプ'),
('m02','normal','ビリリダマ','ヒスイビリリダマ','モンスターボールのような外見','ヒスイはでんき・くさタイプ'),
('m03','normal','マルマイン','ヒスイマルマイン','丸いボール状の姿','ヒスイはでんき・くさタイプ'),
('m04','normal','ウパー','パルデアウパー','頭に枝状の突起がある','パルデアはどく・じめんタイプ'),
('m05','normal','ヤドン','ガラルヤドン','のんびりした姿で尻尾が特徴','ガラルはエスパータイプ単独'),
('m06','normal','ヤドラン','ガラルヤドラン','シェルダーと関連する進化形','ガラルはどく・エスパータイプ'),
('m07','normal','ヤドキング','ガラルヤドキング','頭部にシェルダーがいる','ガラルはどく・エスパータイプ'),
('m08','normal','ジグザグマ','ガラルジグザグマ','ジグザグ模様が特徴','ガラルはあく・ノーマルタイプ'),
('m09','normal','ゴローニャ','アローラゴローニャ','岩のような大きな体','アローラはでんきタイプを持つ'),
('m10','normal','イシツブテ','アローライシツブテ','岩石の体と腕がある','アローラはでんきタイプを持つ'),
('m11','normal','ライチュウ','アローラライチュウ','ピカチュウの進化形','アローラはエスパータイプも持つ'),
('m12','normal','マタドガス','ガラルマタドガス','複数の頭部と煙のイメージ','ガラルはどく・フェアリータイプ'),
('m13','normal','カモネギ','ガラルカモネギ','植物の茎を持つ鳥','ガラルはかくとうタイプ'),
('m14','normal','ベトベター','アローラベトベター','ヘドロのような体','アローラはどく・あくタイプ'),
('m15','normal','ベトベトン','アローラベトベトン','ヘドロのような大きな体','アローラはどく・あくタイプ'),
('h01','hard','プラスル','マイナン','うさぎに似たでんきタイプ','ほおと尻尾の記号が＋と−'),
('h02','hard','ニドラン♀','ニドラン♂','毒のトゲと大きな耳','性別で進化系が異なる'),
('h03','hard','ラティアス','ラティオス','飛行するドラゴン・エスパータイプ','体色と姿の違いがある'),
('h04','hard','トルネロス','ボルトロス','雲に乗る伝説のポケモン','トルネロスはひこう単独、ボルトロスはでんき・ひこう'),
('h05','hard','イルミーゼ','バルビート','ホタルのようなむしタイプ','姿や役割が異なる対のポケモン'),
('h06','hard','ソルロック','ルナトーン','宇宙を連想させるいわ・エスパー','太陽と月がモチーフ'),
('h07','hard','レシラム','ゼクロム','伝説のドラゴンタイプ','レシラムはほのお、ゼクロムはでんきタイプも持つ'),
('h08','hard','ダルマッカ','ガラルダルマッカ','丸い体と大きな顔','ガラルはこおりタイプ'),
('h09','hard','ロズレイド','ロゼリア','花を手にしたくさ・どくタイプ','ロズレイドはロゼリアの進化形'),
('h10','hard','エルレイド','サーナイト','ラルトスから進化するエスパータイプ','エルレイドはかくとう、サーナイトはフェアリータイプも持つ'),
('h11','hard','フラベベ','フラエッテ','花と一緒にいるフェアリータイプ','フラエッテはフラベベの進化形'),
('h12','hard','グレイシア','リーフィア','イーブイの進化形','グレイシアはこおり、リーフィアはくさタイプ'),
('h13','hard','ドガース','マタドガス','毒ガスを連想させるどくタイプ','マタドガスはドガースの進化形'),
('h14','hard','パチリス','エモンガ','小さなリス型のでんきタイプ','エモンガはひこうタイプも持つ'),
('h15','hard','ダンゴロ','ガントル','岩石の体を持ついわタイプ','ガントルはダンゴロの進化形')
) AS seed(original_id,level,a,b,common,difference)
WHERE NOT EXISTS (SELECT 1 FROM public.zoroark_lite_deleted_builtin d WHERE d.id=seed.original_id);

DELETE FROM public.zoroark_topic_builtin_pairs;
CREATE OR REPLACE FUNCTION public.zoroark_lite_delete(p_id bigint,p_expected_status text,p_expected_revision integer,p_confirm boolean) RETURNS bigint LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$ DECLARE v public.zoroark_topic_candidates%ROWTYPE; BEGIN IF NOT public.zoroark_topic_is_admin() OR NOT EXISTS(SELECT 1 FROM public.zoroark_topic_notebook_control WHERE singleton AND writes_enabled) THEN RAISE EXCEPTION 'denied' USING ERRCODE='42501'; END IF; IF p_confirm IS DISTINCT FROM true THEN RAISE EXCEPTION 'confirmation required' USING ERRCODE='22023'; END IF; SELECT * INTO v FROM public.zoroark_topic_candidates WHERE id=p_id FOR UPDATE; IF NOT FOUND OR v.status IS DISTINCT FROM p_expected_status OR v.edit_revision IS DISTINCT FROM p_expected_revision THEN RAISE EXCEPTION 'stale' USING ERRCODE='40001'; END IF; DELETE FROM public.zoroark_topic_change_audit WHERE topic_id=p_id; DELETE FROM public.zoroark_topic_audit WHERE topic_id=p_id; DELETE FROM public.zoroark_topic_candidates WHERE id=p_id; RETURN p_id; END $$;
REVOKE ALL ON FUNCTION public.zoroark_lite_delete(bigint,text,integer,boolean) FROM public,anon; GRANT EXECUTE ON FUNCTION public.zoroark_lite_delete(bigint,text,integer,boolean) TO authenticated;
