/**
 * Static API & Client-Side Weather Engine (GitHub Pages / Serverless Fallback)
 * バックエンドがない環境（GitHub Pages等）では、内蔵マスターデータと
 * 気象庁 (JMA) 公式JSON API・Open-Meteo Forecast/Marine API (CORS対応) を
 * ブラウザから直接取得して、バックエンドAPIと完全互換のレスポンスを生成します。
 */

(function (global) {
  const STATIC_SHIPS = [
    {
      id: "msc_bellissima",
      name: "MSCベリッシマ (MSC Bellissima)",
      company: "MSCクルーズ (MSC Cruises)",
      officialSite: "https://www.msccruises.jp",
      tonnage: "171,598トン (全長315.8m)",
      capacity: "5,655名 (最大5,714名)",
      features: "巨大LEDプロムナード「ガレリア・ベリッシマ」、スワロフスキークリスタル階段、大型アクアパーク、屋内温水プール",
      vibe: "華やか・イタリアン・ファミリー",
      dressCodeRatio: "エレガント(フォーマル) 1回 / ホワイトナイト / イタリアンナイト / カジュアル"
    }
  ];

  const STATIC_PORT_MAP = {
    "那覇": { code: "471000", lat: 26.2414, lng: 127.6744, fullName: "那覇港 第2クルーズバース (新港ふ頭)" },
    "石垣": { code: "474000", lat: 24.3364, lng: 124.1561, fullName: "石垣港 (新港地区)" },
    "基隆": { code: "TW_KEL", lat: 25.1333, lng: 121.7333, fullName: "基隆港 (Keelung, Taiwan)", isOverseas: true },
    "宮古島": { code: "473000", lat: 24.8089, lng: 125.2692, fullName: "平良港 (宮古島)" },
    "平良": { code: "473000", lat: 24.8089, lng: 125.2692, fullName: "平良港 (宮古島)" }
  };

  const STATIC_PORT_GUIDES = {
    "那覇": {
      title: "那覇港 第2クルーズバース (新港ふ頭12号岸壁)",
      pier: "那覇港 第2クルーズバース（新港ふ頭12号岸壁・安謝エリア）※「那覇クルーズターミナル（若狭バース）」とは異なります！",
      access: "那覇空港からタクシーで約20分（約2,000〜2,500円）。ゆいレール「古島駅」「美栄橋駅」からタクシーで約10〜15分。乗務員には必ず「新港ふ頭の第2クルーズバース（大型クルーズ船乗り場）」とお伝えください。",
      sightseeing: ["国際通り", "首里城公園", "第一牧志公設市場", "波上宮・波の上ビーチ", "DMMかりゆし水族館"],
      food: ["沖縄そば・ソーキそば", "あぐー豚しゃぶしゃぶ", "ステーキ", "タコライス", "ブルーシールアイス"],
      tips: "MSCベリッシマの那覇発着は、国際通り近くの「若狭バース」ではなく北側の「第2クルーズバース（新港ふ頭12号岸壁）」です。徒歩での周辺アクセスは不便なためタクシーまたは送迎バスの手配が必須です。"
    },
    "石垣": {
      title: "石垣港 新港地区クルーズ岸壁 (南ぬ浜町)",
      pier: "石垣港 新港地区クルーズ岸壁（南ぬ浜町／サザンゲートブリッジ南側）",
      access: "新港地区岸壁からユーグレナ石垣港離島ターミナル・中心市街地までシャトルバスまたはタクシーで約5〜10分。",
      sightseeing: ["川平湾（グラスボート）", "竹富島（離島ターミナルから高速船15分・水牛車）", "ユーグレナモール", "石垣島鍾乳洞", "玉取崎展望台"],
      food: ["石垣牛ステーキ・ハンバーグ", "八重山そば", "マグロ・海ぶどう丼", "石垣島ミルミル本舗ジェラート", "ジーマーミ豆腐"],
      tips: "船側でパスポート原本を預かるため、下船時は『パスポート顔写真ページのコピー』とクルーズカードの携帯が必須です。1月は北風が強い日があるため風を通さない上着が役立ちます。"
    },
    "基隆": {
      title: "基隆港 西岸旅客中心 (Keelung West Passenger Terminal)",
      pier: "基隆港 西岸旅客中心（西岸旅客ターミナル / W2〜W4岸壁）※入国審査あり",
      access: "ターミナルを出るとすぐ基隆市街地・台鉄「基隆駅」まで徒歩約5〜8分。台北駅へは台鉄区間車（快速）で約40分。九份へはタクシー/Uberで約35〜40分、または駅前バス停から788番バス。",
      sightseeing: ["九份（ジウフェン）の赤い提灯と石段の街並み", "基隆廟口夜市（昼から営業）", "和平島地質公園", "台北101・永康街", "国立故宮博物院"],
      food: ["小籠包", "魯肉飯（ルーローファン）", "基隆廟口の栄養サンドイッチ＆泡泡冰", "牛肉麺", "タピオカミルクティー"],
      tips: "【重要3点】①台湾オンライン入国カード（TWAC: twac.immigration.gov.tw）を到着7日前（12/30〜）にWeb申請し完了画面を保存（紙廃止・船舶名: MSC BELLISSIMA）。②台湾は時差-1時間（船内時計・帰船時間に厳重注意）。③冬の基隆は雨の確率が高いため折りたたみ傘必須。"
    },
    "宮古島": {
      title: "平良港クルーズ岸壁 (漲水地区・宮古島)",
      pier: "平良港クルーズ岸壁（漲水地区）※岸壁構内は安全上徒歩規制あり",
      access: "岸壁からターミナル・市街地側へは無料の専用シャトルバス等で移動。市街地（西里大通り・公設市場）まで車で約5〜10分。観光地は点在しているためレンタカー・観光タクシー・ツアーの事前予約が極めて有効です。",
      sightseeing: ["伊良部大橋＆渡口の浜", "与那覇前浜ビーチ", "東平安名崎", "砂山ビーチ", "雪塩ミュージアム＆池間大橋"],
      food: ["宮古そば", "宮古牛焼肉・ステーキ", "ガーリックシュリンプ（伊良部島）", "雪塩ソフトクリーム", "島おでん・もずく天ぷら"],
      tips: "宮古島は入港時のタクシー台数に限りがあるため、自由行動の場合は事前手配を強く推奨します。1月は北東の風で海辺が涼しいためウインドブレーカーがあると快適です。"
    }
  };

  const STATIC_PACKING_CATEGORIES = [
    {
      category: "必須書類・台湾入国・貴重品",
      items: [
        { id: "doc1", name: "パスポート原本 (残存有効期間 帰国時185日/6ヶ月以上必須)", required: true, checked: false },
        { id: "doc8", name: "パスポート顔写真ページのコピー 2〜3枚 (各寄港地下船時の本人確認用・超重要！)", required: true, checked: false },
        { id: "doc9", name: "台湾オンライン入国カード (TWAC) 登録完了画面・スクショ (到着7日前 12/30〜申請必須・紙廃止)", required: true, checked: false },
        { id: "doc2", name: "MSCクルーズ乗船券 (E-ticket) ＆ 荷物タグ印刷物", required: true, checked: false },
        { id: "doc10", name: "スマホアプリ「MSC for Me」事前ダウンロード (船内スケジュール・マップ確認用)", required: true, checked: false },
        { id: "doc3", name: "海外旅行保険証券 (クレカ付帯条件または個別加入証書)", required: true, checked: false },
        { id: "doc4", name: "クレジットカード (船内決済登録用: VISA / Mastercard / JCB / Amex)", required: true, checked: false },
        { id: "doc5", name: "台湾ドル現金 (夜市・路線バス用小額紙幣) ＆ 日本円現金", required: true, checked: false },
        { id: "doc7", name: "スキミング防止 パスポートケース・貴重品ポーチ", required: false, checked: false, amazon_query: "パスポートケース スキミング防止 首下げ" }
      ]
    },
    {
      category: "MSCベリッシマ ドレスコード・冬期沖縄防風ウェア",
      items: [
        { id: "dr4", name: "エレガントナイト用ジャケット / 襟付きシャツ / きれいめワンピース (1回予定)", required: true, checked: false, amazon_query: "テーラードジャケット メンズ 旅行" },
        { id: "dr1", name: "フォーマル用ネクタイ / スーツ / ドレス小物 (任意・華やかに楽しみたい方向け)", required: false, checked: false, amazon_query: "クルーズ フォーマル ドレス ワンピース" },
        { id: "dr5", name: "ホワイトナイト用 白い服・白い小物 (MSC名物デッキパーティー用)", required: false, checked: false, amazon_query: "ホワイト ワンピース リゾート" },
        { id: "dr6", name: "イタリアンナイト用 緑・白・赤のアクセント小物 (ストール・シャツ等)", required: false, checked: false, amazon_query: "イタリアンカラー スカーフ ストール" },
        { id: "dr7", name: "防風ウインドブレーカー / ライトダウン (1月の沖縄・先島は北東季節風対策必須)", required: true, checked: false, amazon_query: "ライトダウン 防風 ウインドブレーカー" },
        { id: "dr8", name: "長袖シャツ・カーディガン (日中20℃前後の気温差・船内冷房調整用)", required: true, checked: false, amazon_query: "カーディガン UVカット 冷房対策" }
      ]
    },
    {
      category: "船内生活＆客室用 (MSCベリッシマ必需品)",
      items: [
        { id: "cb1", name: "防水ネックストラップ (クルーズカード携帯用・乗下船＆船内決済で常時必須！)", required: true, checked: false, amazon_query: "クルーズ ネックストラップ 防水 パスケース" },
        { id: "cb4", name: "室内用スリッパ / ルームシューズ (MSC客室には備え付けなし)", required: true, checked: false, amazon_query: "折りたたみ スリッパ 旅行用 洗える" },
        { id: "cb10", name: "歯ブラシ・歯磨き粉・ヘアブラシ (海外船のため客室アメニティなし)", required: true, checked: false, amazon_query: "トラベル 歯ブラシセット 旅行用" },
        { id: "cb7", name: "非サージ式 電源タップ (※サージ保護付は保安検査で没収されます)", required: true, checked: false, amazon_query: "電源タップ サージなし 海外旅行" },
        { id: "cb5", name: "超強力マグネットフック (客室の鉄製壁に上着やバッグ・帽子を吊るす定番品)", required: true, checked: false, amazon_query: "超強力 マグネットフック 旅行 クルーズ" },
        { id: "cb6", name: "マルチ変換プラグ (MSC客室はUS/EUプラグ混在) ＆ 急速USB充電器", required: true, checked: false, amazon_query: "海外変換プラグ マルチ USB充電器" },
        { id: "cb8", name: "衣類圧縮バッグ / トラベルパッキングポーチ", required: false, checked: false, amazon_query: "トラベル 圧縮バッグ ファスナー" },
        { id: "cb3", name: "水着 / ラッシュガード (屋内の開閉式温水プール・ジャグジー用)", required: false, checked: false, amazon_query: "ラッシュガード メンズ レディース" }
      ]
    },
    {
      category: "寄港地観光＆衛生・常備薬",
      items: [
        { id: "med1", name: "酔い止め薬 (アネロン ニスキャップ等・1月の東シナ海うねり対策に必須！)", required: true, checked: false, amazon_query: "アネロン 酔い止め" },
        { id: "med7", name: "酔い止めバンド (シーバンド・眠気対策や予備として)", required: false, checked: false, amazon_query: "シーバンド 酔い止め リストバンド" },
        { id: "med4", name: "折りたたみ傘 / 軽量レインコート (冬の基隆は雨天率が高いため必須！)", required: true, checked: false, amazon_query: "折りたたみ傘 超軽量 晴雨兼用 遮光" },
        { id: "med2", name: "常備薬 (胃腸薬・解熱鎮痛薬・絆創膏・のど飴・マスク)", required: true, checked: false, amazon_query: "トラベル ピルケース お薬ポーチ" },
        { id: "med3", name: "寄港地用軽量折りたたみリュック / モバイルバッテリー", required: true, checked: false, amazon_query: "折りたたみリュック 軽量 防水" },
        { id: "med5", name: "日焼け止め / サングラス (南西諸島の晴天時・洋上デッキ用)", required: false, checked: false, amazon_query: "日焼け止め ウォータープルーフ" },
        { id: "med6", name: "歩きやすいスニーカー (九份の石段・国際通り・離島散策用)", required: true, checked: false, amazon_query: "ウォーキングシューズ 歩きやすい 旅行" }
      ]
    }
  ];

  const STATIC_ITINERARY_BASE = {
    found: true,
    cruiseId: "msc_2027_0103",
    cruiseCode: "MSC-OKA-2027-0103",
    source: "MSCクルーズ公式サイト / HIS / ベストワンクルーズ / クルーズプラネット",
    sourceUrl: "https://www.msccruises.jp",
    ship: STATIC_SHIPS[0],
    departureDate: "2027-01-03",
    title: "那覇発着 石垣島・台湾(基隆)・宮古島 新春クルーズ 4泊5日",
    nights: 4,
    totalDays: 5,
    schedule: [
      {
        dayNumber: 1, date: "2027/01/03", isoDate: "2027-01-03", weekday: "日",
        port: "那覇", arrive: "--:--", depart: "19:00", type: "departure",
        highlight: "那覇港 第2クルーズバース（新港ふ頭12号岸壁 ※若狭バースではないので注意）より19:00出港！乗船後はガレリア・ベリッシマ散策＆避難訓練。",
        dress: "カジュアル", lat: 26.2414, lng: 127.6744, guide: STATIC_PORT_GUIDES["那覇"]
      },
      {
        dayNumber: 2, date: "2027/01/04", isoDate: "2027-01-04", weekday: "月",
        port: "石垣", arrive: "09:00", depart: "19:00", type: "port",
        highlight: "石垣港 新港地区クルーズ岸壁着岸（09:00〜19:00）。川平湾、竹富島、ユーグレナモール、石垣牛＆八重山そば。※下船時パスポートコピー携帯必須。",
        dress: "エレガント (フォーマル推奨)", lat: 24.3364, lng: 124.1561, guide: STATIC_PORT_GUIDES["石垣"]
      },
      {
        dayNumber: 3, date: "2027/01/05", isoDate: "2027-01-05", weekday: "火",
        port: "基隆", arrive: "07:00", depart: "18:00", type: "port",
        highlight: "台湾・基隆港 西岸旅客中心着岸（07:00〜18:00 ※現地時差-1時間）。九份観光、台北101、基隆廟口夜市。※台湾オンライン入国カードTWAC事前登録必須。",
        dress: "ホワイトナイト (白の服装・小物推奨)", lat: 25.1333, lng: 121.7333, guide: STATIC_PORT_GUIDES["基隆"]
      },
      {
        dayNumber: 4, date: "2027/01/06", isoDate: "2027-01-06", weekday: "水",
        port: "宮古島", arrive: "08:00", depart: "18:00", type: "port",
        highlight: "平良港クルーズ岸壁（漲水地区）着岸（08:00〜18:00 ※岸壁内は専用シャトルバス移動）。伊良部大橋、与那覇前浜ビーチ、宮古そば＆宮古牛。",
        dress: "イタリアンナイト (緑・白・赤推奨)", lat: 24.8089, lng: 125.2692, guide: STATIC_PORT_GUIDES["宮古島"]
      },
      {
        dayNumber: 5, date: "2027/01/07", isoDate: "2027-01-07", weekday: "木",
        port: "那覇", arrive: "07:00", depart: "--:--", type: "arrival",
        highlight: "那覇港 第2クルーズバース（新港ふ頭12号岸壁）午前7:00帰港・順次下船。国際通り散策や首里城観光後に帰路へ。",
        dress: "カジュアル", lat: 26.2414, lng: 127.6744, guide: STATIC_PORT_GUIDES["那覇"]
      }
    ]
  };

  function wmoToDesc(code) {
    const c = parseInt(code, 10) || 0;
    if (c === 0) return { text: "快晴", icon: "sun", color: "text-amber-500" };
    if (c === 1) return { text: "晴れ", icon: "sun", color: "text-amber-500" };
    if (c === 2) return { text: "晴れ時々くもり", icon: "cloud-sun", color: "text-amber-400" };
    if (c === 3) return { text: "くもり", icon: "cloud", color: "text-slate-400" };
    if (c === 45 || c === 48) return { text: "霧", icon: "cloud-fog", color: "text-slate-400" };
    if (c === 51 || c === 53) return { text: "くもり", icon: "cloud", color: "text-slate-400" };
    if ([55, 61, 80].includes(c)) return { text: "くもり一時雨", icon: "cloud-rain", color: "text-sky-400" };
    if ([63, 65, 81, 82].includes(c)) return { text: "雨", icon: "cloud-rain", color: "text-blue-500" };
    if ([71, 73, 75, 85, 86].includes(c)) return { text: "雪", icon: "cloud-snow", color: "text-cyan-400" };
    if ([95, 96, 99].includes(c)) return { text: "雷雨", icon: "cloud-lightning", color: "text-blue-600" };
    return { text: "晴れ時々くもり", icon: "cloud-sun", color: "text-amber-400" };
  }

  function jmaCodeToInfo(code, rawText) {
    const map = {
      "100": { text: "晴れ", icon: "sun", color: "text-amber-500" },
      "101": { text: "晴れ時々くもり", icon: "cloud-sun", color: "text-amber-400" },
      "102": { text: "晴れ一時雨", icon: "cloud-sun-rain", color: "text-sky-400" },
      "103": { text: "晴れ時々雨", icon: "cloud-sun-rain", color: "text-sky-400" },
      "110": { text: "晴れ後くもり", icon: "cloud-sun", color: "text-amber-400" },
      "111": { text: "晴れ後雨", icon: "cloud-sun-rain", color: "text-sky-400" },
      "200": { text: "くもり", icon: "cloud", color: "text-slate-400" },
      "201": { text: "くもり時々晴れ", icon: "cloud-sun", color: "text-amber-400" },
      "202": { text: "くもり一時雨", icon: "cloud-rain", color: "text-sky-400" },
      "203": { text: "くもり時々雨", icon: "cloud-rain", color: "text-sky-400" },
      "210": { text: "くもり後晴れ", icon: "cloud-sun", color: "text-amber-400" },
      "211": { text: "くもり後雨", icon: "cloud-rain", color: "text-sky-400" },
      "300": { text: "雨", icon: "cloud-rain", color: "text-blue-500" },
      "301": { text: "雨時々晴れ", icon: "cloud-sun-rain", color: "text-sky-400" },
      "302": { text: "雨時々くもり", icon: "cloud-rain", color: "text-blue-400" }
    };
    if (map[code]) return map[code];
    const t = rawText || "";
    if (t.includes("雷")) return { text: "雷雨", icon: "cloud-lightning", color: "text-blue-600" };
    if (t.includes("雨")) return { text: t.includes("晴") ? "晴れ一時雨" : "くもり一時雨", icon: "cloud-rain", color: "text-sky-400" };
    if (t.includes("晴") && (t.includes("くもり") || t.includes("曇"))) return { text: "晴れ時々くもり", icon: "cloud-sun", color: "text-amber-400" };
    if (t.includes("晴")) return { text: "晴れ", icon: "sun", color: "text-amber-500" };
    if (t.includes("くもり") || t.includes("曇")) return { text: "くもり", icon: "cloud", color: "text-slate-400" };
    return { text: "晴れ時々くもり", icon: "cloud-sun", color: "text-amber-400" };
  }

  async function fetchOpenMeteoWithMarine(lat, lng, portName) {
    const omUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&hourly=weather_code,temperature_2m,precipitation_probability,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,windspeed_10m_max&timezone=Asia%2FTokyo&forecast_days=16`;
    const marineUrl = `https://marine-api.open-meteo.com/v1/marine?latitude=${lat}&longitude=${lng}&daily=wave_height_max&timezone=Asia%2FTokyo&forecast_days=8`;

    const [omRes, marRes] = await Promise.allSettled([
      fetch(omUrl).then(r => r.json()),
      fetch(marineUrl).then(r => r.json())
    ]);

    const om = omRes.status === "fulfilled" ? omRes.value : {};
    const mar = marRes.status === "fulfilled" ? marRes.value : {};

    const hourly = {};
    const h = om.hourly || {};
    (h.time || []).forEach((ht, i) => {
      const info = wmoToDesc(h.weather_code?.[i]);
      const t = h.temperature_2m?.[i];
      const p = h.precipitation_probability?.[i];
      const w = h.wind_speed_10m?.[i];
      hourly[ht] = {
        weather: info.text,
        icon: info.icon,
        color: info.color,
        temp: t !== null && t !== undefined ? `${Math.round(t)}℃` : "--",
        pop: p !== null && p !== undefined ? `${p}%` : "--",
        wind: w !== null && w !== undefined ? `${w}km/h` : ""
      };
    });

    const marineWaveByDate = {};
    if (mar.daily && mar.daily.time) {
      mar.daily.time.forEach((dt, i) => {
        const wh = mar.daily.wave_height_max?.[i];
        if (wh !== null && wh !== undefined) {
          marineWaveByDate[dt] = `約 ${Number(wh).toFixed(1)}m`;
        }
      });
    }

    const forecasts = [];
    const d = om.daily || {};
    (d.time || []).forEach((dt, i) => {
      const info = wmoToDesc(d.weather_code?.[i]);
      const tMin = d.temperature_2m_min?.[i];
      const tMax = d.temperature_2m_max?.[i];
      const pop = d.precipitation_probability_max?.[i];
      const wind = d.windspeed_10m_max?.[i];
      const wave = marineWaveByDate[dt] || "1.0〜2.0m";
      forecasts.push({
        datetime: `${dt}T00:00:00+09:00`,
        date: dt,
        weatherCode: String(d.weather_code?.[i] ?? "1"),
        weather: info.text,
        rawWeather: `Open-Meteo: ${info.text}`,
        icon: info.icon,
        color: info.color,
        wind: wind !== null && wind !== undefined ? `最大風速 ${wind} km/h` : "",
        wave: wave,
        pop: pop !== null && pop !== undefined ? `${pop}%` : "--",
        tempMin: tMin !== null && tMin !== undefined ? `${Math.round(tMin)}℃` : "--",
        tempMax: tMax !== null && tMax !== undefined ? `${Math.round(tMax)}℃` : "--",
        reliability: "",
        advice: `${portName}の予報（Open-Meteo連携）。1月の海況・防風対策をご確認のうえお出かけください。`
      });
    });

    const todayStr = new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
    const waveInfo = marineWaveByDate[todayStr] || forecasts[0]?.wave || "約 1.5m";

    return {
      source: "Open-Meteo (気象庁/ECMWF/Marine直接連携)",
      publishingOffice: "Open-Meteo Global Marine",
      forecasts,
      hourly,
      waveInfo
    };
  }

  async function fetchPortWeatherClient(portName) {
    const pInfo = STATIC_PORT_MAP[portName];
    if (!pInfo) return null;

    const omData = await fetchOpenMeteoWithMarine(pInfo.lat, pInfo.lng, portName);
    const nowJst = new Date(Date.now() + 9 * 3600 * 1000);
    const pad = n => String(n).padStart(2, "0");
    const fetchedAt = `${nowJst.getUTCFullYear()}/${pad(nowJst.getUTCMonth() + 1)}/${pad(nowJst.getUTCDate())} ${pad(nowJst.getUTCHours())}:${pad(nowJst.getUTCMinutes())}:${pad(nowJst.getUTCSeconds())}`;
    let reportDisplay = `${pad(nowJst.getUTCMonth() + 1)}/${pad(nowJst.getUTCDate())} ${pad(nowJst.getUTCHours())}:${pad(nowJst.getUTCMinutes())}`;

    // 海外港（基隆）は Open-Meteo + Marine をそのまま返却
    if (pInfo.isOverseas) {
      return {
        port: pInfo.fullName,
        portKey: portName,
        lat: pInfo.lat,
        lng: pInfo.lng,
        matched: true,
        isCwa: true,
        source: "Open-Meteo / Marine API (台湾・基隆直接連携)",
        publishingOffice: "Open-Meteo Marine",
        reportDatetime: "",
        reportDisplay,
        fetchedAt,
        cached: false,
        waveInfo: `${omData.waveInfo} (基隆沖・東シナ海南部)`,
        forecasts: omData.forecasts,
        hourly: omData.hourly
      };
    }

    // 国内港（那覇・石垣・宮古島）は気象庁 (JMA) 公式JSON API を直接取得してマージ
    try {
      const jmaRes = await fetch(`https://www.jma.go.jp/bosai/forecast/data/forecast/${pInfo.code}.json`);
      if (jmaRes.ok) {
        const jma = await jmaRes.json();
        const main = jma[0] || {};
        const ts = main.timeSeries || [];
        const ts0 = ts[0] || {};
        const area0 = (ts0.areas || [])[0] || {};
        const timeDefines = ts0.timeDefines || [];
        const waves = area0.waves || [];

        if (main.reportDatetime) {
          const clean = main.reportDatetime.split("+")[0].replace("T", " ");
          reportDisplay = clean.slice(5, 16).replace("-", "/");
        }

        const omByDate = {};
        omData.forecasts.forEach(f => { omByDate[f.date] = f; });

        const weeklyMap = {};
        if (jma[1] && jma[1].timeSeries) {
          const wts0 = jma[1].timeSeries[0] || {};
          const wArea = (wts0.areas || [])[0] || {};
          (wts0.timeDefines || []).forEach((dt, i) => {
            const dk = dt.split("T")[0];
            weeklyMap[dk] = {
              reliability: (wArea.reliabilities?.[i] || "").trim(),
              weatherCode: wArea.weatherCodes?.[i] || "100",
              pop: wArea.pops?.[i] !== "" && wArea.pops?.[i] !== undefined ? `${wArea.pops[i]}%` : ""
            };
          });
          const wts1 = jma[1].timeSeries[1] || {};
          const tArea = (wts1.areas || [])[0] || {};
          (wts1.timeDefines || []).forEach((dt, i) => {
            const dk = dt.split("T")[0];
            weeklyMap[dk] = weeklyMap[dk] || {};
            weeklyMap[dk].min = tArea.tempsMin?.[i];
            weeklyMap[dk].max = tArea.tempsMax?.[i];
          });
        }

        const mergedForecasts = [];
        const added = new Set();

        timeDefines.forEach((dt, idx) => {
          const dk = dt.split("T")[0];
          added.add(dk);
          const code = area0.weatherCodes?.[idx] || "100";
          const rawW = area0.weathers?.[idx] || "";
          const cInfo = jmaCodeToInfo(code, rawW);
          const wt = weeklyMap[dk] || {};
          const omFc = omByDate[dk] || {};

          const tMin = wt.min && wt.min !== "" ? `${wt.min}℃` : (omFc.tempMin || "--");
          const tMax = wt.max && wt.max !== "" ? `${wt.max}℃` : (omFc.tempMax || "--");

          mergedForecasts.push({
            datetime: dt,
            date: dk,
            weatherCode: code,
            weather: cInfo.text,
            rawWeather: rawW.replace(/　/g, " "),
            icon: cInfo.icon,
            color: cInfo.color,
            wind: (area0.winds?.[idx] || "").replace(/　/g, " "),
            wave: (waves[idx] || omFc.wave || "").replace(/　/g, " "),
            pop: wt.pop || omFc.pop || "--",
            tempMin: tMin,
            tempMax: tMax,
            reliability: wt.reliability || "",
            advice: `気象庁 (JMA) 公式予報：${cInfo.text}`
          });
        });

        Object.keys(weeklyMap).forEach(dk => {
          if (added.has(dk)) return;
          added.add(dk);
          const wt = weeklyMap[dk];
          const cInfo = jmaCodeToInfo(wt.weatherCode || "100", "");
          const omFc = omByDate[dk] || {};
          mergedForecasts.push({
            datetime: `${dk}T00:00:00+09:00`,
            date: dk,
            weatherCode: wt.weatherCode || "100",
            weather: cInfo.text,
            rawWeather: cInfo.text,
            icon: cInfo.icon,
            color: cInfo.color,
            wind: omFc.wind || "",
            wave: omFc.wave || "",
            pop: wt.pop || omFc.pop || "--",
            tempMin: wt.min && wt.min !== "" ? `${wt.min}℃` : (omFc.tempMin || "--"),
            tempMax: wt.max && wt.max !== "" ? `${wt.max}℃` : (omFc.tempMax || "--"),
            reliability: wt.reliability || "",
            advice: `気象庁 (JMA) 週間予報：${cInfo.text}`
          });
        });

        // 8〜16日先をOpen-Meteoで補完
        omData.forecasts.forEach(omFc => {
          if (!added.has(omFc.date)) {
            added.add(omFc.date);
            mergedForecasts.push(omFc);
          }
        });

        return {
          port: pInfo.fullName,
          portKey: portName,
          lat: pInfo.lat,
          lng: pInfo.lng,
          matched: true,
          source: "気象庁 (JMA) / Open-Meteo直接連携",
          publishingOffice: main.publishingOffice || "気象庁",
          reportDatetime: main.reportDatetime || "",
          reportDisplay,
          fetchedAt,
          cached: false,
          waveInfo: (waves[0] || omData.waveInfo || "").replace(/　/g, " "),
          forecasts: mergedForecasts,
          hourly: omData.hourly
        };
      }
    } catch (e) {
      console.warn(`JMA direct fetch failed for ${portName}, using Open-Meteo fallback:`, e);
    }

    return {
      port: pInfo.fullName,
      portKey: portName,
      lat: pInfo.lat,
      lng: pInfo.lng,
      matched: true,
      source: omData.source,
      publishingOffice: omData.publishingOffice,
      reportDatetime: "",
      reportDisplay,
      fetchedAt,
      cached: false,
      waveInfo: omData.waveInfo,
      forecasts: omData.forecasts,
      hourly: omData.hourly
    };
  }

  async function buildStaticItineraryResponse() {
    const clone = JSON.parse(JSON.stringify(STATIC_ITINERARY_BASE));
    const uniquePorts = [...new Set(clone.schedule.map(d => d.port))];
    const weatherEntries = await Promise.all(
      uniquePorts.map(async p => [p, await fetchPortWeatherClient(p)])
    );
    const weatherMap = Object.fromEntries(weatherEntries);

    let reportDisplay = "";
    let fetchedAt = "";
    clone.schedule = clone.schedule.map(d => {
      const w = weatherMap[d.port] || null;
      if (w) {
        if (!reportDisplay && w.reportDisplay) reportDisplay = w.reportDisplay;
        if (!fetchedAt && w.fetchedAt) fetchedAt = w.fetchedAt;
      }
      return { ...d, weather: w };
    });

    clone.weatherProvider = "jma-static";
    clone.weatherReportDisplay = reportDisplay || "最新";
    clone.weatherFetchedAt = fetchedAt || "";
    clone.isFromCache = false;

    return { success: true, found: true, itinerary: clone };
  }

  function isGitHubOrStaticHost() {
    const h = window.location.hostname || "";
    return window.location.protocol === "file:" || h.endsWith("github.io") || h.endsWith("pages.dev");
  }

  async function apiRequest(endpoint, options = {}) {
    const cleanPath = endpoint.replace(/^\/+/, "");

    if (!isGitHubOrStaticHost()) {
      try {
        const res = await fetch(cleanPath, options);
        const ct = res.headers.get("content-type") || "";
        if (res.ok && ct.includes("application/json")) {
          return await res.json();
        }
      } catch (e) {
        console.info("Backend API unreachable, falling back to static client engine:", cleanPath);
      }
    }

    // Static fallback routing
    if (cleanPath.startsWith("api/ships")) {
      return { success: true, ships: STATIC_SHIPS };
    }
    if (cleanPath.startsWith("api/ports")) {
      const ports = Object.keys(STATIC_PORT_MAP).map(k => ({
        name: k,
        fullName: STATIC_PORT_MAP[k].fullName,
        lat: STATIC_PORT_MAP[k].lat,
        lng: STATIC_PORT_MAP[k].lng,
        code: STATIC_PORT_MAP[k].code,
        guide: STATIC_PORT_GUIDES[k] || {}
      }));
      return { success: true, ports };
    }
    if (cleanPath.startsWith("api/packing-list")) {
      return { success: true, categories: STATIC_PACKING_CATEGORIES };
    }
    if (cleanPath.startsWith("api/available-cruises")) {
      return {
        success: true,
        cruises: [{
          id: STATIC_ITINERARY_BASE.cruiseId,
          shipId: STATIC_ITINERARY_BASE.ship.id,
          shipName: STATIC_ITINERARY_BASE.ship.name,
          cruiseCode: STATIC_ITINERARY_BASE.cruiseCode,
          departureDate: STATIC_ITINERARY_BASE.departureDate,
          nights: STATIC_ITINERARY_BASE.nights,
          title: STATIC_ITINERARY_BASE.title,
          source: STATIC_ITINERARY_BASE.source
        }]
      };
    }
    if (cleanPath.startsWith("api/itinerary")) {
      return await buildStaticItineraryResponse();
    }

    return { success: false };
  }

  // 静的ホスティング環境ではサーバー専用リンク（/logs 等）を非表示にする
  document.addEventListener("DOMContentLoaded", () => {
    if (isGitHubOrStaticHost()) {
      document.querySelectorAll('a[href="/logs"], a[href="logs"]').forEach(el => {
        el.classList.add("hidden");
      });
    }
  });

  global.CruiseStaticApi = {
    request: apiRequest,
    isStaticHost: isGitHubOrStaticHost
  };
})(window);
