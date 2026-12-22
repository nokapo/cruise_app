"""
クルーズ船・公式航路マスターデータ＆厳格検証モジュール
クルーズ会社公式サイト（MSC, Princess, 郵船, 商船三井, Costa, Cunard）および
日本国内クルーズ専業旅行社（ベストワンクルーズ, クルーズプラネット, 郵船トラベル）に
掲載されている実運航スケジュールのみを管理・提供します。
※該当する公式日程が存在しない場合、推測や架空の自動生成は行わず「見つからない」旨を返します。
"""

from datetime import datetime
from typing import List, Dict, Any, Optional

# 主要クルーズ船マスター
CRUISE_SHIPS = [
    {
        "id": "msc_bellissima",
        "name": "MSCベリッシマ (MSC Bellissima)",
        "company": "MSCクルーズ (MSC Cruises)",
        "officialSite": "https://www.msccruises.jp",
        "specialistSites": ["ベストワンクルーズ (best1cruise.com)", "クルーズプラネット (cruiseplanet.co.jp)"],
        "tonnage": "171,598トン (全長315.8m)",
        "capacity": "5,655名 (最大5,714名)",
        "features": "巨大LEDプロムナード「ガレリア・ベリッシマ」、スワロフスキークリスタル階段、大型アクアパーク、屋内温水プール",
        "vibe": "華やか・イタリアン・ファミリー",
        "dressCodeRatio": "エレガント(フォーマル) 1回 / ホワイトナイト / イタリアンナイト / カジュアル"
    },
    {
        "id": "diamond_princess",
        "name": "ダイヤモンド・プリンセス (Diamond Princess)",
        "company": "プリンセス・クルーズ (Princess Cruises)",
        "officialSite": "https://www.princesscruises.jp",
        "specialistSites": ["ベストワンクルーズ (best1cruise.com)", "郵船トラベル (ytk.jp)", "クルーズプラネット"],
        "tonnage": "115,875トン",
        "capacity": "2,706名",
        "features": "日本生まれ（三菱重工長崎造船所建造）、展望大浴場「泉の湯」、寿司レストラン「海(Kai)」",
        "vibe": "上質・プレミアム・落ち着いた大人の船旅",
        "dressCodeRatio": "フォーマル 2回 / スマートカジュアル"
    },
    {
        "id": "asuka_2",
        "name": "飛鳥II (Asuka II)",
        "company": "郵船クルーズ (NYK Cruises)",
        "officialSite": "https://www.asukacruise.co.jp",
        "specialistSites": ["郵船トラベル (ytk.jp)", "クルーズプラネット (cruiseplanet.co.jp)"],
        "tonnage": "50,444トン",
        "capacity": "872名",
        "features": "日本最高峰のラグジュアリー客船。全室海側、展望大浴場「グランドスパ」、本格和食会席",
        "vibe": "純和風最高峰ラグジュアリー・極上のおもてなし",
        "dressCodeRatio": "フォーマル / インフォーマル / カジュアル"
    },
    {
        "id": "asuka_3",
        "name": "飛鳥III (Asuka III)",
        "company": "郵船クルーズ (NYK Cruises / 新造船)",
        "officialSite": "https://www.asukacruise.co.jp",
        "specialistSites": ["郵船トラベル (ytk.jp)", "ベストワンクルーズ"],
        "tonnage": "52,200トン",
        "capacity": "740名",
        "features": "日本の美と最先端LNG環境性能を融合。全客室バルコニー付き、現代アートを多数展示する動く洋上美術館",
        "vibe": "最新鋭・エレガント・芸術の薫る旅",
        "dressCodeRatio": "フォーマル / インフォーマル / カジュアル"
    },
    {
        "id": "nippon_maru",
        "name": "にっぽん丸 (Nippon Maru)",
        "company": "商船三井クルーズ (MOL Cruises)",
        "officialSite": "https://www.nipponmaru.jp",
        "specialistSites": ["クルーズプラネット", "ベストワンクルーズ", "郵船トラベル"],
        "tonnage": "22,472トン",
        "capacity": "449名",
        "features": "「食のにっぽん丸」と称される美食の船。小回りの利く船体を活かした全国名港・離島への寄港",
        "vibe": "美食・離島探訪・心地よい親しみやすさ",
        "dressCodeRatio": "セミフォーマル / カジュアル"
    },
    {
        "id": "mitsui_ocean_fuji",
        "name": "MITSUI OCEAN FUJI (ミツイ オーシャン フジ)",
        "company": "商船三井クルーズ (MOL Cruises)",
        "officialSite": "https://www.mitsuioceancruises.com",
        "specialistSites": ["クルーズプラネット", "ベストワンクルーズ", "郵船トラベル"],
        "tonnage": "32,477トン",
        "capacity": "458名",
        "features": "全室スイート仕様のラグジュアリー客船。日本の上質と快適性を兼ね備えた大人の隠れ家",
        "vibe": "オールスイート・極上リラックス・美食",
        "dressCodeRatio": "エレガントカジュアル / カジュアル"
    },
    {
        "id": "costa_serena",
        "name": "コスタ セレーナ (Costa Serena)",
        "company": "コスタ クルーズ (Costa Cruises)",
        "officialSite": "https://www.costajapan.com",
        "specialistSites": ["ベストワンクルーズ (best1cruise.com)", "クルーズプラネット"],
        "tonnage": "114,288トン",
        "capacity": "3,780名",
        "features": "古代ギリシャ・ローマ神話をテーマにした陽気なイタリアンスタイル大型船",
        "vibe": "陽気・ファミリー・アクティブ",
        "dressCodeRatio": "ガラナイト / テーマナイト / カジュアル"
    },
    {
        "id": "queen_elizabeth",
        "name": "クイーン・エリザベス (Queen Elizabeth)",
        "company": "キュナード・ライン (Cunard Line)",
        "officialSite": "https://www.cunard.jp",
        "specialistSites": ["ベストワンクルーズ", "クルーズプラネット", "郵船トラベル"],
        "tonnage": "90,901トン",
        "capacity": "2,081名",
        "features": "英国伝統のアフタヌーンティー、ボールルーム（舞踏室）生演奏、アールデコ調の気品",
        "vibe": "英国伝統・グラマラス・正統派オーシャンライナー",
        "dressCodeRatio": "ガラ・イブニング (ブラックタイ) / スマートカジュアル"
    },
    {
        "id": "celebrity_millennium",
        "name": "セレブリティ・ミレニアム (Celebrity Millennium)",
        "company": "セレブリティ・クルーズ (Celebrity Cruises)",
        "officialSite": "https://www.celebritycruises.jp",
        "specialistSites": ["ベストワンクルーズ", "クルーズプラネット"],
        "tonnage": "90,963トン",
        "capacity": "2,218名",
        "features": "モダンラグジュアリーデザイン、ミシュラン星付きシェフ監修ダイニング、ルーフトップラウンジ",
        "vibe": "モダンラグジュアリー・ハイセンス",
        "dressCodeRatio": "イブニング・シック / スマートカジュアル"
    },
    {
        "id": "spectrum_of_the_seas",
        "name": "スペクトラム・オブ・ザ・シーズ (Spectrum of the Seas)",
        "company": "ロイヤル・カリビアン・インターナショナル",
        "officialSite": "https://www.royalcaribbean.jp",
        "specialistSites": ["ベストワンクルーズ", "クルーズプラネット"],
        "tonnage": "169,379トン",
        "capacity": "5,622名",
        "features": "展望カプセル「ノース・スター」、スカイダイビング「リップコード」、ロボットバーテンダー",
        "vibe": "ハイテク・エンタメ満載・アクティブ",
        "dressCodeRatio": "フォーマル / スマートカジュアル / カジュアル"
    }
]

# 公式サイトおよび専業旅行会社（ベストワン・クルーズプラネット・郵船トラベル等）に
# 掲載されている実運航スケジュールの厳格データセット
VERIFIED_OFFICIAL_CRUISES = [
    # ================= 1. MSCベリッシマ =================
    {
        "id": "msc_2027_0103",
        "shipId": "msc_bellissima",
        "shipName": "MSCベリッシマ (MSC Bellissima)",
        "cruiseCode": "MSC-OKA-2027-0103",
        "departureDate": "2027-01-03",
        "nights": 4,
        "title": "那覇発着 石垣島・台湾(基隆)・宮古島 新春クルーズ 4泊5日",
        "source": "MSCクルーズ公式サイト / HIS / ベストワンクルーズ / クルーズプラネット",
        "sourceUrl": "https://www.msccruises.jp",
        "days": [
            {"day": 1, "port": "那覇", "arrive": "--:--", "depart": "19:00", "type": "departure", "highlight": "那覇港 第2クルーズバース（新港ふ頭12号岸壁 ※若狭バースではないので注意）より19:00出港！乗船後はガレリア・ベリッシマ散策＆避難訓練。", "dress": "カジュアル"},
            {"day": 2, "port": "石垣", "arrive": "09:00", "depart": "19:00", "type": "port", "highlight": "石垣港 新港地区クルーズ岸壁着岸（09:00〜19:00）。川平湾、竹富島、ユーグレナモール、石垣牛＆八重山そば。※下船時パスポートコピー携帯必須。", "dress": "エレガント (フォーマル推奨)"},
            {"day": 3, "port": "基隆", "arrive": "07:00", "depart": "18:00", "type": "port", "highlight": "台湾・基隆港 西岸旅客中心着岸（07:00〜18:00 ※現地時差-1時間）。九份観光、台北101、基隆廟口夜市。※台湾オンライン入国カードTWAC事前登録必須。", "dress": "ホワイトナイト (白の服装・小物推奨)"},
            {"day": 4, "port": "宮古島", "arrive": "08:00", "depart": "18:00", "type": "port", "highlight": "平良港クルーズ岸壁（漲水地区）着岸（08:00〜18:00 ※岸壁内は専用シャトルバス移動）。伊良部大橋、与那覇前浜ビーチ、宮古そば＆宮古牛。", "dress": "イタリアンナイト (緑・白・赤推奨)"},
            {"day": 5, "port": "那覇", "arrive": "07:00", "depart": "--:--", "type": "arrival", "highlight": "那覇港 第2クルーズバース（新港ふ頭12号岸壁）午前7:00帰港・順次下船。国際通り散策や首里城観光後に帰路へ。", "dress": "カジュアル"}
        ]
    },
    {
        "id": "msc_2026_0918",
        "shipId": "msc_bellissima",
        "shipName": "MSCベリッシマ (MSC Bellissima)",
        "cruiseCode": "MSC-JPN-2026-09A",
        "departureDate": "2026-09-18",
        "nights": 5,
        "title": "東京発着 秋の連休 那覇・石垣・基隆アイランドクルーズ 5泊6日",
        "source": "MSCクルーズ公式サイト / ベストワンクルーズ (best1cruise.com)",
        "sourceUrl": "https://www.best1cruise.com",
        "days": [
            {"day": 1, "port": "東京", "arrive": "--:--", "depart": "19:00", "type": "departure", "highlight": "東京国際クルーズターミナルより出港。夜景をバックにセイルアウェイパーティー！", "dress": "カジュアル"},
            {"day": 2, "port": "終日航海 (Pacific Ocean)", "arrive": "--:--", "depart": "--:--", "type": "sea", "highlight": "太平洋を南下。LEDプロムナードでのショーやアクアパークを満喫！", "dress": "ガラナイト (フォーマル)"},
            {"day": 3, "port": "那覇", "arrive": "07:00", "depart": "18:00", "type": "port", "highlight": "国際通り散策、首里城公園、美ら海水族館（オプショナルツアー）など沖縄を満喫！", "dress": "カジュアル"},
            {"day": 4, "port": "基隆", "arrive": "08:00", "depart": "17:00", "type": "port", "highlight": "台湾・基隆港寄港。九份（ジウフェン）観光や台北のグルメ・夜市散策！", "dress": "ホワイトナイト (白の服装推奨)"},
            {"day": 5, "port": "終日航海 (East China Sea)", "arrive": "--:--", "depart": "--:--", "type": "sea", "highlight": "洋上最後の終日航海。スワロフスキー階段記念撮影とディナー！", "dress": "イタリアンナイト"},
            {"day": 6, "port": "東京", "arrive": "07:00", "depart": "--:--", "type": "arrival", "highlight": "東京国際クルーズターミナル帰港・下船。", "dress": "カジュアル"}
        ]
    },
    {
        "id": "msc_2026_1010",
        "shipId": "msc_bellissima",
        "shipName": "MSCベリッシマ (MSC Bellissima)",
        "cruiseCode": "MSC-JPN-2026-10B",
        "departureDate": "2026-10-10",
        "nights": 6,
        "title": "横浜発着 秋の沖縄・石垣・台湾リゾートクルーズ 6泊7日",
        "source": "MSCクルーズ公式サイト / クルーズプラネット (cruiseplanet.co.jp)",
        "sourceUrl": "https://www.cruiseplanet.co.jp",
        "days": [
            {"day": 1, "port": "横浜", "arrive": "--:--", "depart": "17:00", "type": "departure", "highlight": "横浜大黒ふ頭より出港。ベイブリッジをくぐる感動の出港セレモニー！", "dress": "カジュアル"},
            {"day": 2, "port": "終日航海 (Pacific Ocean)", "arrive": "--:--", "depart": "--:--", "type": "sea", "highlight": "太平洋を南下。プロムナードでの音楽生演奏やシルク仕様シアターショー。", "dress": "ガラナイト (フォーマル)"},
            {"day": 3, "port": "那覇", "arrive": "07:00", "depart": "19:00", "type": "port", "highlight": "那覇若狭バース着岸。第一牧志公設市場や首里城公園観光。", "dress": "カジュアル"},
            {"day": 4, "port": "石垣", "arrive": "08:00", "depart": "18:00", "type": "port", "highlight": "エメラルドグリーンの川平湾、八重山そば、石垣牛グルメ。", "dress": "ホワイトナイト"},
            {"day": 5, "port": "基隆", "arrive": "07:00", "depart": "17:00", "type": "port", "highlight": "千と千尋の舞台「九份」散策、基隆廟口夜市の名物屋台。", "dress": "イタリアンナイト"},
            {"day": 6, "port": "終日航海 (East China Sea)", "arrive": "--:--", "depart": "--:--", "type": "sea", "highlight": "洋上最後の1日。フェアウェルパーティーとショッピング。", "dress": "スマートカジュアル"},
            {"day": 7, "port": "横浜", "arrive": "06:30", "depart": "--:--", "type": "arrival", "highlight": "横浜大黒ふ頭帰港・順次下船。", "dress": "カジュアル"}
        ]
    },
    {
        "id": "msc_2027_0429",
        "shipId": "msc_bellissima",
        "shipName": "MSCベリッシマ (MSC Bellissima)",
        "cruiseCode": "MSC-GW2027",
        "departureDate": "2027-04-29",
        "nights": 5,
        "title": "東京発着 ゴールデンウィーク 済州島・佐世保クルーズ 5泊6日",
        "source": "ベストワンクルーズ (best1cruise.com) / MSC公式",
        "sourceUrl": "https://www.best1cruise.com",
        "days": [
            {"day": 1, "port": "東京", "arrive": "--:--", "depart": "18:00", "type": "departure", "highlight": "東京国際クルーズターミナルよりGWクルーズ出港！", "dress": "カジュアル"},
            {"day": 2, "port": "終日航海 (Japan Sea)", "arrive": "--:--", "depart": "--:--", "type": "sea", "highlight": "終日航海日。船内アクティビティやシアターショーを満喫。", "dress": "ガラナイト"},
            {"day": 3, "port": "済州", "arrive": "08:00", "depart": "17:00", "type": "port", "highlight": "韓国・済州島（チェジュ）。世界遺産・城山日出峰や韓国グルメ・免税店散策。", "dress": "ホワイトナイト"},
            {"day": 4, "port": "佐世保", "arrive": "07:00", "depart": "16:00", "type": "port", "highlight": "九十九島の絶景、佐世保バーガー、ハウステンボス観光。", "dress": "イタリアンナイト"},
            {"day": 5, "port": "終日航海 (Pacific)", "arrive": "--:--", "depart": "--:--", "type": "sea", "highlight": "洋上最後の終日航海日。フェアウェルディナー。", "dress": "スマートカジュアル"},
            {"day": 6, "port": "東京", "arrive": "07:00", "depart": "--:--", "type": "arrival", "highlight": "東京国際クルーズターミナル帰港・下船。", "dress": "カジュアル"}
        ]
    },

    # ================= 2. ダイヤモンド・プリンセス =================
    {
        "id": "dp_2026_0915",
        "shipId": "diamond_princess",
        "shipName": "ダイヤモンド・プリンセス (Diamond Princess)",
        "cruiseCode": "DP-2026-0915",
        "departureDate": "2026-09-15",
        "nights": 7,
        "title": "ダイヤモンド・プリンセス 九州・釜山 8日間（台風避航 変更日程）",
        "source": "プリンセス・クルーズ公式アプリ / 台風避航変更旅程",
        "sourceUrl": "https://www.princesscruises.jp",
        "days": [
            {"day": 1, "port": "横浜", "arrive": "--:--", "depart": "15:00", "type": "departure", "highlight": "横浜港（大さん橋）より午後3:00出港。セイルアウェイパーティー！※送迎サービスなし（各自手配）", "dress": "カジュアル"},
            {"day": 2, "port": "終日航海 (Pacific Ocean)", "arrive": "--:--", "depart": "--:--", "type": "sea", "highlight": "終日クルージング。展望大浴場「泉の湯」やプールデッキ、アフタヌーンティーを満喫。", "dress": "フォーマル (キャプテンズ・ウェルカム)"},
            {"day": 3, "port": "長崎", "arrive": "10:00", "depart": "19:00", "type": "port", "highlight": "長崎港松が枝ターミナル着岸（10:00〜19:00）。グラバー園、大浦天主堂、長崎ちゃんぽん。", "dress": "スマートカジュアル"},
            {"day": 4, "port": "釜山", "arrive": "07:00", "depart": "--:--", "type": "port", "highlight": "韓国・釜山港国際ターミナル着岸（07:00入港・停泊）。チャガルチ市場、海雲台、免税店散策。", "dress": "スマートカジュアル"},
            {"day": 5, "port": "釜山", "arrive": "--:--", "depart": "16:00", "type": "port", "highlight": "釜山港停泊・午後4:00出港。市内観光やショッピング、出港後は洋上ディナー。", "dress": "フォーマル (ガラナイト)"},
            {"day": 6, "port": "終日航海 (Pacific)", "arrive": "--:--", "depart": "--:--", "type": "sea", "highlight": "【台風避航・高知抜港】終日クルージング。船内アクティビティ、展望大浴場「泉の湯」、特製ディナーを満喫。", "dress": "スマートカジュアル"},
            {"day": 7, "port": "終日航海 (Pacific)", "arrive": "--:--", "depart": "--:--", "type": "sea", "highlight": "【台風避航・清水抜港】洋上最後の終日航海。フェアウェルパーティーとショッピング。", "dress": "スマートカジュアル"},
            {"day": 8, "port": "横浜", "arrive": "06:30", "depart": "--:--", "type": "arrival", "highlight": "横浜港午前6:30入港・順次下船。※下船後送迎サービスなし（各自手配）", "dress": "カジュアル"}
        ]
    },
    {
        "id": "dp_2026_0508",
        "shipId": "diamond_princess",
        "shipName": "ダイヤモンド・プリンセス (Diamond Princess)",
        "cruiseCode": "DP-2026-05A",
        "departureDate": "2026-05-08",
        "nights": 9,
        "title": "横浜発着 ぐるり日本周遊と韓国・釜山 9泊10日",
        "source": "プリンセス・クルーズ公式サイト (princesscruises.jp) / 郵船トラベル (ytk.jp)",
        "sourceUrl": "https://www.princesscruises.jp",
        "days": [
            {"day": 1, "port": "横浜", "arrive": "--:--", "depart": "16:00", "type": "departure", "highlight": "横浜大さん橋より出港。グランド・プラザでのシャンパンウォーターフォール！", "dress": "カジュアル"},
            {"day": 2, "port": "終日航海 (Pacific)", "arrive": "--:--", "depart": "--:--", "type": "sea", "highlight": "展望大浴場「泉の湯」から大海原を望む極上のリラックスタイム。", "dress": "フォーマル"},
            {"day": 3, "port": "神戸", "arrive": "07:00", "depart": "22:00", "type": "port", "highlight": "神戸港・異人館散策、神戸牛ディナーや有馬温泉日帰り入浴！", "dress": "スマートカジュアル"},
            {"day": 4, "port": "高知", "arrive": "08:00", "depart": "18:00", "type": "port", "highlight": "高知城、桂浜、ひろめ市場で名物「カツオの藁焼きタタキ」！", "dress": "カジュアル"},
            {"day": 5, "port": "長崎", "arrive": "08:00", "depart": "18:00", "type": "port", "highlight": "グラバー園、大浦天主堂、平和公園、長崎ちゃんぽんの味覚。", "dress": "スマートカジュアル"},
            {"day": 6, "port": "釜山", "arrive": "07:00", "depart": "17:00", "type": "port", "highlight": "韓国・釜山港。海雲台ビーチやチャガルチ市場、本場焼肉グルメ。", "dress": "カジュアル"},
            {"day": 7, "port": "境港", "arrive": "08:00", "depart": "18:00", "type": "port", "highlight": "水木しげるロード、国宝松江城、足立美術館の日本庭園鑑賞。", "dress": "スマートカジュアル"},
            {"day": 8, "port": "青森", "arrive": "07:00", "depart": "17:00", "type": "port", "highlight": "ねぶたの家ワ・ラッセ、八甲田山麓、奥入瀬渓流観光。", "dress": "フォーマル"},
            {"day": 9, "port": "終日航海 (Pacific)", "arrive": "--:--", "depart": "--:--", "type": "sea", "highlight": "プリンセス・シアターでの本格プロダクションショーと洋上ディナー。", "dress": "スマートカジュアル"},
            {"day": 10, "port": "横浜", "arrive": "06:30", "depart": "--:--", "type": "arrival", "highlight": "横浜大さん橋に帰港。下船。", "dress": "カジュアル"}
        ]
    },
    {
        "id": "dp_2026_0612",
        "shipId": "diamond_princess",
        "shipName": "ダイヤモンド・プリンセス (Diamond Princess)",
        "cruiseCode": "DP-2026-06B",
        "departureDate": "2026-06-12",
        "nights": 8,
        "title": "横浜発着 初夏の北海道・みちのく周遊と釜山 8泊9日",
        "source": "プリンセス・クルーズ公式サイト / ベストワンクルーズ",
        "sourceUrl": "https://www.princesscruises.jp",
        "days": [
            {"day": 1, "port": "横浜", "arrive": "--:--", "depart": "17:00", "type": "departure", "highlight": "横浜大さん橋より出港。心地よい海風とともに北の大地へ針路をとります。", "dress": "カジュアル"},
            {"day": 2, "port": "終日航海 (Sanriku)", "arrive": "--:--", "depart": "--:--", "type": "sea", "highlight": "三陸沖を北上。洋上デッキでのアフタヌーンティータイム。", "dress": "フォーマル"},
            {"day": 3, "port": "釧路", "arrive": "08:00", "depart": "17:00", "type": "port", "highlight": "釧路湿原の壮大な大自然、和商市場の「勝手丼」を満喫。", "dress": "スマートカジュアル"},
            {"day": 4, "port": "小樽", "arrive": "08:00", "depart": "18:00", "type": "port", "highlight": "小樽運河、北一硝子、ルタオ本店、札幌市内観光。", "dress": "スマートカジュアル"},
            {"day": 5, "port": "函館", "arrive": "07:00", "depart": "23:00", "type": "port", "highlight": "函館山からの100万ドルの夜景、朝市と歴史的洋館群の散策。", "dress": "カジュアル"},
            {"day": 6, "port": "秋田", "arrive": "08:00", "depart": "18:00", "type": "port", "highlight": "竿燈まつり実演見学、千秋公園、稲庭うどんを堪能。", "dress": "スマートカジュアル"},
            {"day": 7, "port": "釜山", "arrive": "09:00", "depart": "18:00", "type": "port", "highlight": "韓国・釜山に寄港。免税店ショッピングと本場グルメ。", "dress": "フォーマル"},
            {"day": 8, "port": "終日航海 (Pacific)", "arrive": "--:--", "depart": "--:--", "type": "sea", "highlight": "フェアウェルパーティーと星空映画鑑賞。", "dress": "スマートカジュアル"},
            {"day": 9, "port": "横浜", "arrive": "06:30", "depart": "--:--", "type": "arrival", "highlight": "横浜大さん橋帰港・下船。", "dress": "カジュアル"}
        ]
    },
    {
        "id": "dp_2027_0429",
        "shipId": "diamond_princess",
        "shipName": "ダイヤモンド・プリンセス (Diamond Princess)",
        "cruiseCode": "DP-2027-GW",
        "departureDate": "2027-04-29",
        "nights": 9,
        "title": "横浜発着 碧き楽園 沖縄と台湾の休日クルーズ 9泊10日",
        "source": "プリンセス・クルーズ公式日程表 / ベストワンクルーズ (best1cruise.com)",
        "sourceUrl": "https://www.best1cruise.com",
        "days": [
            {"day": 1, "port": "横浜", "arrive": "--:--", "depart": "16:00", "type": "departure", "highlight": "横浜港大さん橋よりGWクルーズ出港！", "dress": "カジュアル"},
            {"day": 2, "port": "終日航海 (Pacific)", "arrive": "--:--", "depart": "--:--", "type": "sea", "highlight": "太平洋を南下。展望大浴場「泉の湯」やプールで優雅な休日。", "dress": "フォーマル"},
            {"day": 3, "port": "那覇", "arrive": "09:00", "depart": "22:00", "type": "port", "highlight": "首里城公園、国際通り散策、沖縄民謡ライブ鑑賞。", "dress": "スマートカジュアル"},
            {"day": 4, "port": "石垣", "arrive": "08:00", "depart": "18:00", "type": "port", "highlight": "川平湾グラスボート観光、竹富島水牛車ツアー。", "dress": "カジュアル"},
            {"day": 5, "port": "基隆", "arrive": "07:00", "depart": "18:00", "type": "port", "highlight": "台湾・九份散策、台北101展望台、故宮博物院。", "dress": "スマートカジュアル"},
            {"day": 6, "port": "花蓮", "arrive": "07:00", "depart": "16:00", "type": "port", "highlight": "世界屈指の大渓谷「太魯閣（タロコ）峡谷」の絶景ツアー。", "dress": "カジュアル"},
            {"day": 7, "port": "終日航海 (East China Sea)", "arrive": "--:--", "depart": "--:--", "type": "sea", "highlight": "洋上でのアフタヌーンティーとシアターショー鑑賞。", "dress": "フォーマル"},
            {"day": 8, "port": "鹿児島", "arrive": "07:00", "depart": "17:00", "type": "port", "highlight": "桜島ビュー、仙巌園、黒豚とんかつランチ。", "dress": "スマートカジュアル"},
            {"day": 9, "port": "終日航海 (Pacific)", "arrive": "--:--", "depart": "--:--", "type": "sea", "highlight": "フェアウェルシャンパンパーティーとディナー。", "dress": "スマートカジュアル"},
            {"day": 10, "port": "横浜", "arrive": "06:30", "depart": "--:--", "type": "arrival", "highlight": "横浜港帰港・順次下船。", "dress": "カジュアル"}
        ]
    },

    # ================= 3. 飛鳥II =================
    {
        "id": "asuka2_2026_0520",
        "shipId": "asuka_2",
        "shipName": "飛鳥II (Asuka II)",
        "cruiseCode": "ASK-2026-SETO",
        "departureDate": "2026-05-20",
        "nights": 7,
        "title": "横浜発着 新緑の瀬戸内海クルーズと別府・神戸 7泊8日",
        "source": "郵船クルーズ公式サイト (asukacruise.co.jp) / 郵船トラベル (ytk.jp)",
        "sourceUrl": "https://www.asukacruise.co.jp",
        "days": [
            {"day": 1, "port": "横浜", "arrive": "--:--", "depart": "17:00", "type": "departure", "highlight": "飛鳥II伝統の出港ドラの音とともに横浜大さん橋を出港。", "dress": "インフォーマル"},
            {"day": 2, "port": "終日航海 (Pacific)", "arrive": "--:--", "depart": "--:--", "type": "sea", "highlight": "洋上カフェ「ビスタラウンジ」での優雅な時間、グランドスパ展望風呂。", "dress": "フォーマル"},
            {"day": 3, "port": "別府", "arrive": "08:00", "depart": "17:00", "type": "port", "highlight": "別府温泉地獄めぐり、竹瓦温泉、豊後牛の昼食。", "dress": "カジュアル"},
            {"day": 4, "port": "広島", "arrive": "08:00", "depart": "18:00", "type": "port", "highlight": "世界遺産・宮島厳島神社参拝、広島平和記念公園。", "dress": "インフォーマル"},
            {"day": 5, "port": "高松", "arrive": "08:00", "depart": "17:00", "type": "port", "highlight": "特別名勝・栗林公園の日本庭園鑑賞、讃岐うどん巡り。", "dress": "カジュアル"},
            {"day": 6, "port": "神戸", "arrive": "08:00", "depart": "19:00", "type": "port", "highlight": "神戸港中突堤着岸。異人館散策、神戸スイーツ堪能。", "dress": "フォーマル"},
            {"day": 7, "port": "終日航海 (瀬戸内海)", "arrive": "--:--", "depart": "--:--", "type": "sea", "highlight": "飛鳥総料理長による特製フレンチフルコースディナー。", "dress": "インフォーマル"},
            {"day": 8, "port": "横浜", "arrive": "09:00", "depart": "--:--", "type": "arrival", "highlight": "横浜大さん橋帰港。", "dress": "カジュアル"}
        ]
    },

    # ================= 4. にっぽん丸 =================
    {
        "id": "nippon_2026_0720",
        "shipId": "nippon_maru",
        "shipName": "にっぽん丸 (Nippon Maru)",
        "cruiseCode": "NP-2026-ISLAND",
        "departureDate": "2026-07-20",
        "nights": 6,
        "title": "東京発着 奄美・屋久島・南西諸島 プレミアムクルーズ 6泊7日",
        "source": "商船三井クルーズ公式サイト (nipponmaru.jp) / クルーズプラネット",
        "sourceUrl": "https://www.nipponmaru.jp",
        "days": [
            {"day": 1, "port": "東京", "arrive": "--:--", "depart": "17:30", "type": "departure", "highlight": "東京国際クルーズターミナルより出港。レインボーブリッジ通過！", "dress": "カジュアル"},
            {"day": 2, "port": "終日航海 (Kuroshio)", "arrive": "--:--", "depart": "--:--", "type": "sea", "highlight": "「食のにっぽん丸」の職人握り寿司、ラウンジ生演奏鑑賞。", "dress": "セミフォーマル"},
            {"day": 3, "port": "奄美", "arrive": "08:00", "depart": "17:00", "type": "port", "highlight": "名瀬港着岸。金作原原生林散策、マングローブカヌー、鶏飯ランチ。", "dress": "カジュアル"},
            {"day": 4, "port": "那覇", "arrive": "08:00", "depart": "19:00", "type": "port", "highlight": "壺屋やちむん通り散策、沖縄伝統舞踊エイサー鑑賞。", "dress": "カジュアル"},
            {"day": 5, "port": "鹿児島", "arrive": "08:00", "depart": "16:00", "type": "port", "highlight": "雄大な桜島を望むクルージングと薩摩歴史探訪。", "dress": "セミフォーマル"},
            {"day": 6, "port": "終日航海 (Pacific)", "arrive": "--:--", "depart": "--:--", "type": "sea", "highlight": "にっぽん丸特製プレミアムローストビーフディナー。", "dress": "カジュアル"},
            {"day": 7, "port": "東京", "arrive": "09:30", "depart": "--:--", "type": "arrival", "highlight": "東京国際クルーズターミナル帰港・下船。", "dress": "カジュアル"}
        ]
    }
]

# 寄港地ガイド情報
PORT_GUIDE_DB = {
    "横浜": {
        "title": "横浜港 (大さん橋 / 大黒 / 新港)",
        "pier": "大さん橋国際客船ターミナル / 大黒ふ頭客船ターミナル / 新港ふ頭 (横浜ハンマーヘッド)",
        "access": "大さん橋：みなとみらい線日本大通り駅徒歩7分。大黒：無料シャトルバス運行あり。新港：馬車道駅徒歩10分。",
        "sightseeing": ["横浜赤レンガ倉庫", "横浜中華街", "山下公園", "みなとみらい21", "三溪園"],
        "food": ["横浜中華街の飲茶・小籠包", "家系ラーメン", "牛鍋", "ホテル発祥ナポリタン"],
        "tips": "大さん橋のウッドデッキ「くじらのせなか」は絶好の出港見送りスポット。出港時はベイブリッジ通過の瞬間がハイライトです！"
    },
    "東京": {
        "title": "東京国際クルーズターミナル (江東区青海)",
        "pier": "東京国際クルーズターミナル",
        "access": "ゆりかもめ「東京国際クルーズターミナル駅」徒歩8分、りんかい線「東京テレポート駅」徒歩15分。",
        "sightseeing": ["お台場海浜公園", "チームラボプラネッツ", "銀座", "浅草寺・スカイツリー", "築地場外市場"],
        "food": ["江戸前寿司", "もんじゃ焼き", "深川めし", "天ぷら"],
        "tips": "レインボーブリッジを通過できない超大型船（MSCベリッシマ等）も着岸可能な東京の海の玄関口です。"
    },
    "神戸": {
        "title": "神戸港 (中突堤 / ポートターミナル)",
        "pier": "神戸ポートターミナル (新港第4突堤) / 中突堤旅客ターミナル (メリケンパーク)",
        "access": "ポートターミナル：ポートライナー「ポートターミナル駅」直結。中突堤：地下鉄みなと元町駅徒歩5分、JR元町駅徒歩15分。",
        "sightseeing": ["神戸ポートタワー", "北野異人館街", "メリケンパーク", "有馬温泉", "六甲山天覧台"],
        "food": ["神戸牛ステーキ", "明石焼き", "神戸スイーツ・洋菓子", "中華街（南京町）の豚まん"],
        "tips": "市街地（三宮・元町）へのアクセスが抜群。港町情緒と六甲山の山並みを背景にした素晴らしい夜景が楽しめます。"
    },
    "那覇": {
        "title": "那覇港 第2クルーズバース (新港ふ頭12号岸壁)",
        "pier": "那覇港 第2クルーズバース（新港ふ頭12号岸壁・安謝エリア）※「那覇クルーズターミナル（若狭バース）」とは異なります！",
        "access": "那覇空港からタクシーで約20分（約2,000〜2,500円）。ゆいレール「古島駅」「美栄橋駅」からタクシーで約10〜15分。乗務員には必ず「新港ふ頭の第2クルーズバース（大型クルーズ船乗り場）」とお伝えください。",
        "sightseeing": ["国際通り", "首里城公園", "第一牧志公設市場", "波上宮・波の上ビーチ", "DMMかりゆし水族館（瀬長島ウミカジテラス経由）"],
        "food": ["沖縄そば・ソーキそば", "あぐー豚しゃぶしゃぶ", "ステーキ（沖縄締めステーキ文化）", "タコライス", "ブルーシールアイス"],
        "tips": "MSCベリッシマの那覇発着は、国際通り近くの「若狭バース」ではなく北側の「第2クルーズバース（新港ふ頭12号岸壁）」です。徒歩での周辺アクセスは不便なためタクシーまたは送迎バスの手配が必須です。"
    },
    "石垣": {
        "title": "石垣港 新港地区クルーズ岸壁 (南ぬ浜町)",
        "pier": "石垣港 新港地区クルーズ岸壁（南ぬ浜町／サザンゲートブリッジ南側）",
        "access": "新港地区岸壁からユーグレナ石垣港離島ターミナル・中心市街地までシャトルバスまたはタクシーで約5〜10分（徒歩は規制・距離ありのためシャトル等推奨）。",
        "sightseeing": ["川平湾（グラスボート）", "竹富島（離島ターミナルから高速船15分・水牛車）", "ユーグレナモール", "石垣島鍾乳洞", "玉取崎展望台"],
        "food": ["石垣牛ステーキ・ハンバーグ", "八重山そば", "マグロ・海ぶどう丼", "石垣島ミルミル本舗ジェラート", "ジーマーミ豆腐"],
        "tips": "船側でパスポート原本を預かるため、下船時は『パスポート顔写真ページのコピー』とクルーズカードの携帯が必須です。1月は北風が強い日があるため風を通さない上着が役立ちます。"
    },
    "基隆": {
        "title": "基隆港 西岸旅客中心 (Keelung West Passenger Terminal)",
        "pier": "基隆港 西岸旅客中心（西岸旅客ターミナル / W2〜W4岸壁）※入国審査あり",
        "access": "ターミナルを出るとすぐ基隆市街地・台鉄「基隆駅」まで徒歩約5〜8分。台北駅へは台鉄区間車（快速）で約40分。九份へはタクシー/Uberで約35〜40分、または駅前バス停から788番バス。",
        "sightseeing": ["九份（ジウフェン）の赤い提灯と石段の街並み", "基隆廟口夜市（昼から営業）", "和平島地質公園", "台北101・永康街", "国立故宮博物院"],
        "food": ["小籠包（鼎泰豊・基隆ローカル店）", "魯肉飯（ルーローファン）", "基隆廟口の栄養サンドイッチ＆泡泡冰", "牛肉麺", "タピオカミルクティー"],
        "tips": "【重要3点】①台湾オンライン入国カード（TWAC: twac.immigration.gov.tw）を到着7日前（12/30〜）にWeb申請し完了画面を保存（紙廃止・船舶名: MSC BELLISSIMA）。②台湾は時差-1時間（船内時計・帰船時間に厳重注意）。③冬の基隆は雨の確率が高いため折りたたみ傘必須。"
    },
    "宮古島": {
        "title": "平良港クルーズ岸壁 (漲水地区・宮古島)",
        "pier": "平良港クルーズ岸壁（漲水地区）※岸壁構内は安全上徒歩規制あり",
        "access": "岸壁からターミナル・市街地側へは無料の専用シャトルバス等で移動。市街地（西里大通り・公設市場）まで車で約5〜10分。観光地は点在しているためレンタカー・観光タクシー・オプショナルツアーの事前予約が極めて有効です。",
        "sightseeing": ["伊良部大橋＆渡口の浜", "与那覇前浜ビーチ（東洋一と称される白砂）", "東平安名崎", "砂山ビーチ", "雪塩ミュージアム＆池間大橋"],
        "food": ["宮古そば", "宮古牛焼肉・ステーキ", "ガーリックシュリンプ（伊良部島）", "雪塩ソフトクリーム", "島おでん・もずく天ぷら"],
        "tips": "宮古島は入港時のタクシー台数に限りがあるため、自由行動の場合は事前手配（観光タクシー・レンタカー配車・ツアー）を強く推奨します。1月は北東の風で海辺が涼しいためウインドブレーカーがあると快適です。"
    },
    "平良": {
        "title": "平良港クルーズ岸壁 (漲水地区・宮古島)",
        "pier": "平良港クルーズ岸壁（漲水地区）※岸壁構内は安全上徒歩規制あり",
        "access": "岸壁からターミナル・市街地側へは無料の専用シャトルバス等で移動。市街地まで車で約5〜10分。観光はレンタカー・観光タクシー・ツアーの事前予約推奨。",
        "sightseeing": ["伊良部大橋", "与那覇前浜ビーチ", "東平安名崎", "砂山ビーチ", "雪塩ミュージアム"],
        "food": ["宮古そば", "宮古牛ステーキ", "雪塩ソフトクリーム", "島おでん"],
        "tips": "1月の宮古島は北風対策の防風ジャケットと、岸壁からの移動手段の事前手配が安心です。"
    },
    "釜山": {
        "title": "釜山港 (Busan Port, Korea)",
        "pier": "釜山港国際旅客ターミナル (新港) または 影島国際クルーズターミナル",
        "access": "国際旅客ターミナル：KTX釜山駅まで連絡通路で直結（徒歩約10分）。地下鉄1号線「草梁駅」徒歩10分。",
        "sightseeing": ["チャガルチ市場・国際市場", "甘川文化村（マチュピチュ）", "海東龍宮寺", "海雲台（ヘウンデ）ビーチ", "南浦洞（ナンポドン）"],
        "food": ["本場サムギョプサル・韓国焼肉", "テジクッパ（豚骨クッパ）", "ミルミョン（釜山冷麺）", "海鮮チヂミ"],
        "tips": "韓国ウォン（KRW）またはクレジットカードが広く利用可能。釜山駅直結で地下鉄での市内移動が非常にスムーズです。当アプリではNAVER天気（韓国気象庁KMA）からリアルタイム気象データを取得しています。"
    },
    "函館": {
        "title": "函館港 (港町ふ頭 / 若松ふ頭)",
        "pier": "若松ふ頭 (函館駅徒歩圏内) または 港町ふ頭 (シャトルバス運行)",
        "access": "若松ふ頭：JR函館駅・朝市まで徒歩約5分。港町ふ頭：駅前行き無料シャトルバス運行。",
        "sightseeing": ["函館山ロープウェイ（夜景）", "函館朝市", "五稜郭タワー・五稜郭公園", "金森赤レンガ倉庫", "八幡坂・元町教会群"],
        "food": ["函館朝市の海鮮丼・イカ刺し", "塩ラーメン", "ラッキーピエロのチャイニーズチキンバーガー", "ハセガワストアのやきとり弁当"],
        "tips": "夜景観賞の時間は混雑するため、出港時間に余裕を持ったスケジュールが大切です。"
    },
    "金沢": {
        "title": "金沢港クルーズターミナル",
        "pier": "金沢港クルーズターミナル (無量寺岸壁)",
        "access": "金沢駅西口まで直行シャトルバスまたは路線バスで約20分、タクシーで約15分。",
        "sightseeing": ["兼六園（日本三名園）", "金沢城公園", "金沢21世紀美術館", "ひがし茶屋街", "近江町市場"],
        "food": ["近江町市場の海鮮丼・のどぐろ", "金沢おでん", "金箔ソフトクリーム", "加賀会席料理"],
        "tips": "美しい海を望む展望デッキやレストランを備えた最新ターミナル。兼六園やひがし茶屋街へは駅からのバスが便利です。"
    },
    "鹿児島": {
        "title": "鹿児島港 (マリンポートかごしま)",
        "pier": "マリンポートかごしま (人工島岸壁)",
        "access": "市街地（天文館・鹿児島中央駅）までシャトルバスまたはタクシーで約20〜25分。",
        "sightseeing": ["桜島（フェリーで15分）", "名勝 仙巌園（磯庭園）", "城山展望台", "維新ふるさと館", "天文館通り"],
        "food": ["かごしま黒豚しゃぶしゃぶ・とんかつ", "さつま揚げ", "白熊（かき氷）", "鹿児島ラーメン", "芋焼酎"],
        "tips": "マリンポートかごしまからは錦江湾越しに雄大な桜島が一望できます。下船時の地元の方々の温かい歓迎セレモニーも名物です。"
    },
    "長崎": {
        "title": "長崎港 (松が枝国際ターミナル)",
        "pier": "松が枝国際観光船埠頭 (世界遺産グラバー園の真下)",
        "access": "路面電車「大浦天主堂駅」徒歩3分。JR長崎駅まで路面電車で約15分。グラバー園・大浦天主堂へは徒歩圏内。",
        "sightseeing": ["グラバー園", "国宝 大浦天主堂", "平和公園・原爆資料館", "出島", "稲佐山（世界新三大夜景）", "眼鏡橋"],
        "food": ["本場長崎ちゃんぽん・皿うどん", "長崎カステラ", "トルコライス", "卓袱料理", "角煮まんじゅう"],
        "tips": "日本で最も市街地に近く便利な港の一つ。大浦天主堂やグラバー園へ徒歩ですぐ行けるため、寄港地観光が非常にスムーズです。"
    },
    "高知": {
        "title": "高知新港 (みらいエコバース)",
        "pier": "高知新港クルーズ客船岸壁",
        "access": "高知駅・中心街（はりまや橋・ひろめ市場）までシャトルバスまたはタクシーで約20〜25分。",
        "sightseeing": ["高知城（現存天守）", "桂浜・坂本龍馬像", "ひろめ市場", "牧野植物園", "竹林寺（五台山展望台）"],
        "food": ["カツオの藁焼きタタキ（塩タタキ）", "屋台餃子", "土佐あかうし", "鍋焼きラーメン", "文旦・ゆずスイーツ"],
        "tips": "「ひろめ市場」は昼から地元の方と観光客で賑わう美食の聖地。目の前で豪快に藁焼きされる出来立てのカツオタタキは絶品です。"
    },
    "清水": {
        "title": "清水港 (日の出ふ頭 / 富士山景観)",
        "pier": "清水港日の出ふ頭旅客船岸壁 (エスパルスドリームプラザ隣接)",
        "access": "JR清水駅・静鉄新清水駅まで無料シャトルバスまたは徒歩約20分。岸壁目の前が商業施設「エスパルスドリームプラザ」。",
        "sightseeing": ["世界遺産 三保の松原（富士山ビュー）", "日本平夢テラス・日本平ロープウェイ", "国宝 久能山東照宮", "清水魚市場 河岸の市"],
        "food": ["清水港直送の生マグロ丼", "駿河湾の生桜えび・生しらす", "静岡おでん", "富士宮やきそば", "静岡茶スイーツ"],
        "tips": "着岸デッキや三保の松原から望む富士山の雄大な姿は日本屈指の美景。岸壁隣接のドリームプラザに寿司ミュージアムやショッピングエリアが揃っています。"
    }
}

def get_ship_info(ship_query: str) -> Optional[Dict[str, Any]]:
    """船名またはIDからクルーズ船情報を検索"""
    q = ship_query.strip().lower()
    for s in CRUISE_SHIPS:
        if s["id"] == q or q in s["name"].lower() or s["name"].lower() in q:
            return s
    return None

def get_available_official_cruises(ship_id: Optional[str] = None) -> List[Dict[str, Any]]:
    """指定された船（または全船）の公式実運航日程一覧を返却"""
    results = []
    for c in VERIFIED_OFFICIAL_CRUISES:
        if not ship_id or c["shipId"] == ship_id or ship_id in c["shipName"]:
            results.append({
                "id": c["id"],
                "shipId": c["shipId"],
                "shipName": c["shipName"],
                "cruiseCode": c["cruiseCode"],
                "departureDate": c["departureDate"],
                "nights": c["nights"],
                "title": c["title"],
                "source": c["source"]
            })
    return results

def find_official_itinerary(ship_query: str, departure_date_str: str, cruise_id: Optional[str] = None) -> Dict[str, Any]:
    """
    船名と出発日から、公式サイト・専業旅行社掲載の公式実運航日程を厳格に照合。
    【重要】該当がない場合は推測や自動生成を行わず、明確にエラーと利用可能な公式日程を返す。
    """
    ship_info = get_ship_info(ship_query)
    ship_id = ship_info["id"] if ship_info else None
    
    # 1. クルーズIDが直接指定されている場合
    if cruise_id:
        for c in VERIFIED_OFFICIAL_CRUISES:
            if c["id"] == cruise_id:
                return _build_itinerary_response(c, ship_info)

    # 2. 船名と出発日で完全一致検索
    target_date = departure_date_str.strip()
    for c in VERIFIED_OFFICIAL_CRUISES:
        # 船の一致判定
        ship_match = False
        if ship_id and c["shipId"] == ship_id:
            ship_match = True
        elif ship_query.strip() in c["shipName"] or c["shipName"] in ship_query.strip():
            ship_match = True
            
        # 出発日の一致判定
        if ship_match and c["departureDate"] == target_date:
            return _build_itinerary_response(c, ship_info)

    # 3. 該当が見つからない場合（推測・自動生成は一切行わない）
    available_dates = []
    if ship_id:
        for c in VERIFIED_OFFICIAL_CRUISES:
            if c["shipId"] == ship_id:
                available_dates.append({
                    "id": c["id"],
                    "date": c["departureDate"],
                    "title": c["title"],
                    "nights": c["nights"],
                    "source": c["source"]
                })

    return {
        "found": False,
        "ship": ship_info or {"name": ship_query, "company": "未登録クルーズ会社"},
        "departureDate": departure_date_str,
        "message": f"指定された出発日（{departure_date_str}）の「{ship_query}」に関する公式・専業旅行社掲載のクルーズ日程は見つかりませんでした。\n※推測による行程の自動生成は行いません。公式実運航スケジュール一覧から選択するか、日付をお確かめください。",
        "availableOfficialDates": available_dates,
        "officialSources": [
            "クルーズ会社公式サイト (MSC, Princess, 郵船クルーズ, 商船三井クルーズ等)",
            "ベストワンクルーズ (best1cruise.com)",
            "クルーズプラネット (cruiseplanet.co.jp)",
            "郵船トラベル (ytk.jp)"
        ]
    }

def _build_itinerary_response(cruise_data: Dict[str, Any], ship_info: Optional[Dict[str, Any]]) -> Dict[str, Any]:
    """厳格な公式データをレスポンス形式に整形"""
    ship = ship_info or {
        "id": cruise_data["shipId"],
        "name": cruise_data["shipName"],
        "company": "クルーズ会社",
        "tonnage": "公式カタログ準拠",
        "capacity": "公式カタログ準拠",
        "features": "公式掲載航路",
        "dressCodeRatio": "公式ドレスコード"
    }

    schedule_days = []
    weekdays_jp = ["月", "火", "水", "木", "金", "土", "日"]
    dep_dt = datetime.strptime(cruise_data["departureDate"], "%Y-%m-%d")

    for i, d in enumerate(cruise_data["days"]):
        from datetime import timedelta
        current_dt = dep_dt + timedelta(days=i)
        date_fmt = current_dt.strftime("%Y/%m/%d")
        weekday_str = weekdays_jp[current_dt.weekday()]
        iso_date = current_dt.strftime("%Y-%m-%d")
        port_guide = PORT_GUIDE_DB.get(d["port"], None)

        schedule_days.append({
            "dayNumber": d["day"],
            "date": date_fmt,
            "isoDate": iso_date,
            "weekday": weekday_str,
            "port": d["port"],
            "arrive": d["arrive"],
            "depart": d["depart"],
            "type": d["type"],
            "highlight": d["highlight"],
            "dress": d.get("dress", "スマートカジュアル"),
            "guide": port_guide
        })

    return {
        "found": True,
        "cruiseId": cruise_data["id"],
        "cruiseCode": cruise_data.get("cruiseCode", ""),
        "source": cruise_data.get("source", "クルーズ会社公式 / 専業旅行社掲載"),
        "sourceUrl": cruise_data.get("sourceUrl", ""),
        "ship": ship,
        "departureDate": cruise_data["departureDate"],
        "title": cruise_data["title"],
        "nights": cruise_data["nights"],
        "totalDays": len(schedule_days),
        "schedule": schedule_days
    }
