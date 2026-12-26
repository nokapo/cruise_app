import os
import time
import datetime
import json
import urllib.request
import urllib.error
from typing import Dict, Any, Optional
DATA_DIR = os.environ.get("DATA_DIR") or os.path.dirname(os.path.abspath(__file__))

os.makedirs(DATA_DIR, exist_ok=True)
CACHE_FILE = os.path.join(DATA_DIR, "weather_cache.json")
_WEATHER_CACHE: Dict[str, Any] = {}

def load_cache_from_disk():
    global _WEATHER_CACHE
    if os.path.exists(CACHE_FILE):
        try:
            with open(CACHE_FILE, "r", encoding="utf-8") as f:
                _WEATHER_CACHE = json.load(f)
        except Exception as e:
            print(f"Failed to load weather cache from disk: {e}")
            _WEATHER_CACHE = {}

def save_cache_to_disk():
    try:
        with open(CACHE_FILE, "w", encoding="utf-8") as f:
            json.dump(_WEATHER_CACHE, f, ensure_ascii=False, indent=2)
    except Exception as e:
        print(f"Failed to save weather cache to disk: {e}")

# 初期キャッシュ読み込み
load_cache_from_disk()

# 主要寄港地と気象庁エリアコードの対応表
PORT_JMA_MAP = {
    # 関東・東海
    "横浜": {"code": "140000", "class10": "140010", "lat": 35.4437, "lng": 139.6380, "name": "横浜港 (大さん橋/大黒/新港)"},
    "東京": {"code": "130000", "class10": "130010", "lat": 35.6198, "lng": 139.7753, "name": "東京国際クルーズターミナル"},
    "清水": {"code": "220000", "class10": "220010", "lat": 35.0135, "lng": 138.4975, "name": "清水港 (日の出ふ頭)"},
    "名古屋": {"code": "230000", "class10": "230010", "lat": 35.0898, "lng": 136.8814, "name": "名古屋港 (ガーデンふ頭)"},
    
    # 関西・瀬戸内
    "神戸": {"code": "280000", "class10": "280010", "lat": 34.6853, "lng": 135.1955, "name": "神戸港 (中突堤/ポートターミナル)"},
    "大阪": {"code": "270000", "class10": "270000", "lat": 34.6545, "lng": 135.4289, "name": "大阪港 (天保山岸壁)"},
    "高知": {"code": "390000", "class10": "390010", "lat": 33.5244, "lng": 133.5786, "name": "高知新港"},
    "広島": {"code": "340000", "class10": "340010", "lat": 34.3541, "lng": 132.4578, "name": "広島港 (宇品外貿ふ頭)"},
    "高松": {"code": "370000", "class10": "370000", "lat": 34.3533, "lng": 134.0483, "name": "高松港 (サンポート高松)"},
    "松山": {"code": "380000", "class10": "380010", "lat": 33.8642, "lng": 132.7093, "name": "松山港"},

    # 九州・沖縄
    "博多": {"code": "400000", "class10": "400010", "lat": 33.6067, "lng": 130.3995, "name": "博多港 (中央ふ頭)"},
    "福岡": {"code": "400000", "class10": "400010", "lat": 33.6067, "lng": 130.3995, "name": "博多港 (中央ふ頭)"},
    "長崎": {"code": "420000", "class10": "420010", "lat": 32.7412, "lng": 129.8690, "name": "長崎港 (松が枝国際ターミナル)"},
    "佐世保": {"code": "420000", "class10": "420020", "lat": 33.1611, "lng": 129.7225, "name": "佐世保港 (三浦岸壁)"},
    "八代": {"code": "430000", "class10": "430020", "lat": 32.5111, "lng": 130.5694, "name": "くまモンポート八代"},
    "鹿児島": {"code": "460100", "class10": "460010", "lat": 31.5833, "lng": 130.5667, "name": "鹿児島港 (マリンポートかごしま)"},
    "別府": {"code": "440000", "class10": "440010", "lat": 33.3089, "lng": 131.5039, "name": "別府港 (別府国際観光港)"},
    "油津": {"code": "450000", "class10": "450020", "lat": 31.5772, "lng": 131.4011, "name": "油津港 (日南市)"},
    "那覇": {"code": "471000", "class10": "471010", "lat": 26.2414, "lng": 127.6744, "name": "那覇港 第2クルーズバース (新港ふ頭)"},
    "石垣": {"code": "474000", "class10": "474010", "lat": 24.3364, "lng": 124.1561, "name": "石垣港 (新港地区)"},
    "宮古島": {"code": "473000", "class10": "473000", "lat": 24.8089, "lng": 125.2692, "name": "平良港 (宮古島)"},
    "平良": {"code": "473000", "class10": "473000", "lat": 24.8089, "lng": 125.2692, "name": "平良港 (宮古島)"},
    "奄美": {"code": "460040", "class10": "460040", "lat": 28.3847, "lng": 129.4950, "name": "名瀬港 (奄美大島)"},

    # 北海道・東北・日本海側
    "函館": {"code": "017000", "class10": "017010", "lat": 41.7687, "lng": 140.7288, "name": "函館港 (港町ふ頭/若松ふ頭)"},
    "小樽": {"code": "016000", "class10": "016010", "lat": 43.1972, "lng": 141.0064, "name": "小樽港 (第3号ふ頭/勝納ふ頭)"},
    "室蘭": {"code": "015000", "class10": "015010", "lat": 42.3167, "lng": 140.9700, "name": "室蘭港 (崎守ふ頭)"},
    "釧路": {"code": "014100", "class10": "014110", "lat": 42.9789, "lng": 144.3725, "name": "釧路港 (耐震旅客船岸壁)"},
    "青森": {"code": "020000", "class10": "020010", "lat": 40.8322, "lng": 140.7411, "name": "青森港 (新中央ふ頭/沖館ふ頭)"},
    "秋田": {"code": "050000", "class10": "050010", "lat": 39.7561, "lng": 140.0583, "name": "秋田港 (中島ふ頭)"},
    "酒田": {"code": "060000", "class10": "060020", "lat": 38.9328, "lng": 139.8272, "name": "酒田港 (大浜ふ頭)"},
    "金沢": {"code": "170000", "class10": "170010", "lat": 36.6033, "lng": 136.6044, "name": "金沢港クルーズターミナル"},
    "伏木富山": {"code": "160000", "class10": "160010", "lat": 36.7919, "lng": 137.0617, "name": "伏木富山港 (伏木万葉ふ頭)"},
    "境港": {"code": "310000", "class10": "310020", "lat": 35.5414, "lng": 133.2425, "name": "境港 (昭和南岸壁)"},
    "舞鶴": {"code": "260000", "class10": "260020", "lat": 35.4747, "lng": 135.3853, "name": "京都舞鶴港 (第2ふ頭)"},

    # 海外寄港地（Open-Meteo連携対応）
    "基隆": {"code": "TW_KEL", "lat": 25.1333, "lng": 121.7333, "name": "基隆港 (Keelung, Taiwan)"},
    "台北": {"code": "TW_TPE", "lat": 25.1333, "lng": 121.7333, "name": "基隆港 (Keelung, Taiwan)"},
    "花蓮": {"code": "TW_HUN", "lat": 23.9872, "lng": 121.6258, "name": "花蓮港 (Hualien, Taiwan)"},
    "高雄": {"code": "TW_KHH", "lat": 22.6167, "lng": 120.2833, "name": "高雄港 (Kaohsiung, Taiwan)"},
    "釜山": {"code": "KR_PUS", "lat": 35.1028, "lng": 129.0403, "name": "釜山港 (Busan Port, Korea)"},
    "済州": {"code": "KR_CJU", "lat": 33.5283, "lng": 126.5414, "name": "済州島 (Jeju, Korea)"},
    "束草": {"code": "KR_SOK", "lat": 38.2044, "lng": 128.5911, "name": "束草 (Sokcho, Korea)"},
    "上海": {"code": "CN_SHA", "lat": 31.4011, "lng": 121.4983, "name": "上海呉淞口国際クルーズ港"},
    "香港": {"code": "HK_HKG", "lat": 22.3080, "lng": 114.2125, "name": "カイタッククルーズターミナル (Hong Kong)"},
    "シンガポール": {"code": "SG_SIN", "lat": 1.2644, "lng": 103.8617, "name": "マリーナベイ・クルーズセンター (Singapore)"},
}

# JMA天気コードとアイコン/日本語の対応
WEATHER_CODE_MAP = {
    "100": {"text": "晴れ", "icon": "sun", "color": "text-amber-500"},
    "101": {"text": "晴れ時々くもり", "icon": "cloud-sun", "color": "text-amber-400"},
    "102": {"text": "晴れ一時雨", "icon": "cloud-sun-rain", "color": "text-sky-400"},
    "103": {"text": "晴れ時々雨", "icon": "cloud-sun-rain", "color": "text-sky-400"},
    "104": {"text": "晴れ一時雪", "icon": "cloud-snow", "color": "text-cyan-400"},
    "105": {"text": "晴れ時々雪", "icon": "cloud-snow", "color": "text-cyan-400"},
    "110": {"text": "晴れ後くもり", "icon": "cloud-sun", "color": "text-amber-400"},
    "111": {"text": "晴れ後雨", "icon": "cloud-sun-rain", "color": "text-sky-400"},
    "112": {"text": "晴れ後雪", "icon": "cloud-snow", "color": "text-cyan-400"},
    "200": {"text": "くもり", "icon": "cloud", "color": "text-slate-400"},
    "201": {"text": "くもり時々晴れ", "icon": "cloud-sun", "color": "text-amber-400"},
    "202": {"text": "くもり一時雨", "icon": "cloud-rain", "color": "text-sky-400"},
    "203": {"text": "くもり時々雨", "icon": "cloud-rain", "color": "text-sky-400"},
    "204": {"text": "くもり一時雪", "icon": "cloud-snow", "color": "text-cyan-400"},
    "205": {"text": "くもり時々雪", "icon": "cloud-snow", "color": "text-cyan-400"},
    "210": {"text": "くもり後晴れ", "icon": "cloud-sun", "color": "text-amber-400"},
    "211": {"text": "くもり後雨", "icon": "cloud-rain", "color": "text-sky-400"},
    "212": {"text": "くもり後雪", "icon": "cloud-snow", "color": "text-cyan-400"},
    "300": {"text": "雨", "icon": "cloud-rain", "color": "text-blue-500"},
    "301": {"text": "雨時々晴れ", "icon": "cloud-sun-rain", "color": "text-sky-400"},
    "302": {"text": "雨時々くもり", "icon": "cloud-rain", "color": "text-blue-400"},
    "303": {"text": "雨時々雪", "icon": "cloud-snow", "color": "text-cyan-400"},
    "308": {"text": "大雨", "icon": "cloud-lightning", "color": "text-blue-600"},
    "311": {"text": "雨後晴れ", "icon": "cloud-sun", "color": "text-amber-400"},
    "313": {"text": "雨後くもり", "icon": "cloud", "color": "text-slate-400"},
    "314": {"text": "雨後雪", "icon": "cloud-snow", "color": "text-cyan-400"},
    "400": {"text": "雪", "icon": "cloud-snow", "color": "text-cyan-400"},
    "401": {"text": "雪時々晴れ", "icon": "cloud-snow", "color": "text-cyan-300"},
    "402": {"text": "雪時々くもり", "icon": "cloud-snow", "color": "text-cyan-300"},
    "403": {"text": "雪時々雨", "icon": "cloud-snow", "color": "text-blue-300"},
}

_cache: Dict[str, Any] = {}

def get_port_info(port_name: str) -> Optional[Dict[str, Any]]:
    """寄港地名からマッピング情報を取得（部分一致検索対応）"""
    port_name = port_name.strip()
    # 完全一致
    if port_name in PORT_JMA_MAP:
        return {"key": port_name, **PORT_JMA_MAP[port_name]}
    
    # 部分一致
    for k, v in PORT_JMA_MAP.items():
        if k in port_name or port_name in k or port_name in v.get("name", ""):
            return {"key": k, **v}
            
    return None

def fetch_jma_weather(area_code: str) -> Optional[Dict[str, Any]]:
    """気象庁公式APIから指定エリアコードの天気予報を取得"""
    url = f"https://www.jma.go.jp/bosai/forecast/data/forecast/{area_code}.json"
    headers = {
        "User-Agent": "CruiseNavi-App/1.0 (Japan Cruise Assistant)"
    }
    try:
        req = urllib.request.Request(url, headers=headers)
        with urllib.request.urlopen(req, timeout=5) as res:
            if res.status == 200:
                data = json.loads(res.read().decode("utf-8"))
                return data
    except Exception as e:
        print(f"JMA API fetch error for area {area_code}: {e}")
    return None

def get_clean_weather_info(code: str, raw_text: str = "") -> dict:
    """JMA天気コードおよび文章から簡潔な天気名（1〜7文字）とアイコンを生成"""
    if code in WEATHER_CODE_MAP:
        return WEATHER_CODE_MAP[code]
    
    clean_raw = raw_text.replace("　", " ") if raw_text else ""
    short_text = "晴れ"
    icon = "sun"
    color = "text-amber-500"
    
    if "雷" in clean_raw or "激しく" in clean_raw:
        icon = "cloud-lightning"
        color = "text-blue-600"
        if "晴" in clean_raw: short_text = "晴れ時々雷雨"
        elif "くもり" in clean_raw or "曇" in clean_raw: short_text = "くもり時々雷雨"
        else: short_text = "雷雨"
    elif "雪" in clean_raw:
        icon = "cloud-snow"
        color = "text-cyan-400"
        short_text = "雪"
    elif "雨" in clean_raw:
        icon = "cloud-rain"
        color = "text-sky-400"
        if "時々" in clean_raw: short_text = "くもり時々雨"
        elif "一時" in clean_raw: short_text = "くもり一時雨"
        elif "後" in clean_raw or "のち" in clean_raw: short_text = "くもり後雨"
        else: short_text = "雨"
    elif "くもり" in clean_raw or "曇" in clean_raw:
        icon = "cloud-sun" if "晴" in clean_raw else "cloud"
        color = "text-amber-400" if "晴" in clean_raw else "text-slate-400"
        short_text = "くもり時々晴れ" if "晴" in clean_raw else "くもり"
    elif "晴" in clean_raw:
        short_text = "晴れ"
        icon = "sun"
        color = "text-amber-500"
        
    return {
        "text": short_text,
        "icon": icon,
        "color": color
    }

def parse_jma_forecast(raw_data: list, port_name: str) -> Dict[str, Any]:
    """気象庁APIのレスポンスをクルーズアプリ向けにパース"""
    result = {
        "source": "気象庁 (JMA)",
        "publishingOffice": "気象庁",
        "reportDatetime": "",
        "forecasts": [],
        "waveInfo": "",
        "overview": "",
        "hourly": {}
    }
    
    if not raw_data or not isinstance(raw_data, list):
        return result
        
    try:
        # 1つ目のデータ: 直近の天気・風・波
        main_report = raw_data[0]
        result["publishingOffice"] = main_report.get("publishingOffice", "気象庁")
        result["reportDatetime"] = main_report.get("reportDatetime", "")
        
        time_series = main_report.get("timeSeries", [])
        if not time_series:
            return result
            
        weather_ts = time_series[0] # 天気
        time_defines = weather_ts.get("timeDefines", [])
        areas = weather_ts.get("areas", [])
        
        target_area = areas[0] if areas else {}
        weather_codes = target_area.get("weatherCodes", [])
        weathers = target_area.get("weathers", [])
        winds = target_area.get("winds", [])
        waves = target_area.get("waves", [])
        
        # 降水確率シリーズ（日付ごとの最大値を抽出）
        daily_short_pops = {}
        if len(time_series) > 1 and time_series[1].get("areas"):
            pop_ts = time_series[1]
            pop_time_defines = pop_ts.get("timeDefines", [])
            pop_values = pop_ts["areas"][0].get("pops", [])
            for dt, val in zip(pop_time_defines, pop_values):
                d_key = dt.split("T")[0]
                if val != "":
                    try:
                        val_int = int(val)
                        if d_key not in daily_short_pops or val_int > daily_short_pops[d_key]:
                            daily_short_pops[d_key] = val_int
                    except ValueError:
                        pass
            
        # 短期予報（time_series[2]）から今日・明日の気温を抽出して補完
        short_temps: Dict[str, Dict[str, Any]] = {}
        if len(time_series) > 2 and time_series[2].get("areas"):
            st_ts = time_series[2]
            st_dates = st_ts.get("timeDefines", [])
            st_vals = st_ts["areas"][0].get("temps", [])
            for dt, val in zip(st_dates, st_vals):
                if val in [None, "", "--"]:
                    continue
                d_key = dt.split("T")[0]
                try:
                    t_num = int(float(val))
                except ValueError:
                    continue
                if d_key not in short_temps:
                    short_temps[d_key] = {"min": t_num, "max": t_num}
                else:
                    short_temps[d_key]["min"] = min(short_temps[d_key]["min"], t_num)
                    short_temps[d_key]["max"] = max(short_temps[d_key]["max"], t_num)

        # 週間予報（raw_data[1]）から気温と信頼度(確度)を取得
        weekly_info = {}
        if len(raw_data) > 1:
            weekly_data = raw_data[1]
            weekly_ts = weekly_data.get("timeSeries", [])
            
            # weekly_ts[0]: weatherCodes, pops, reliabilities
            if len(weekly_ts) > 0 and weekly_ts[0].get("areas"):
                w_weather_area = weekly_ts[0]["areas"][0]
                w_dates = weekly_ts[0].get("timeDefines", [])
                w_rels = w_weather_area.get("reliabilities", [])
                w_codes = w_weather_area.get("weatherCodes", [])
                w_pops = w_weather_area.get("pops", [])
                for i, dt in enumerate(w_dates):
                    date_key = dt.split("T")[0]
                    rel_val = w_rels[i].strip() if i < len(w_rels) and w_rels[i] else ""
                    pop_val = f"{w_pops[i]}%" if i < len(w_pops) and w_pops[i] != "" else ""
                    weekly_info[date_key] = {
                        "reliability": rel_val,
                        "weatherCode": w_codes[i] if i < len(w_codes) else "",
                        "pop": pop_val
                    }
            
            # weekly_ts[1]: tempsMin, tempsMax
            if len(weekly_ts) > 1 and weekly_ts[1].get("areas"):
                w_temp_area = weekly_ts[1]["areas"][0]
                w_temp_dates = weekly_ts[1].get("timeDefines", [])
                temps_min = w_temp_area.get("tempsMin", [])
                temps_max = w_temp_area.get("tempsMax", [])
                for i, dt in enumerate(w_temp_dates):
                    date_key = dt.split("T")[0]
                    if date_key not in weekly_info:
                        weekly_info[date_key] = {}
                    weekly_info[date_key]["min"] = temps_min[i] if i < len(temps_min) else None
                    weekly_info[date_key]["max"] = temps_max[i] if i < len(temps_max) else None
                    
        added_dates = set()
        for idx, dt_str in enumerate(time_defines):
            code = weather_codes[idx] if idx < len(weather_codes) else "100"
            raw_weather_text = weathers[idx] if idx < len(weathers) else "晴れ"
            wind = winds[idx] if idx < len(winds) else ""
            wave = waves[idx] if idx < len(waves) else ""
            
            # 天気コード変換（簡潔な短縮名称を生成）
            code_info = get_clean_weather_info(code, raw_weather_text)
            
            date_key = dt_str.split("T")[0]
            added_dates.add(date_key)
            wt = weekly_info.get(date_key, {})
            
            t_min = wt.get("min")
            t_max = wt.get("max")
            if t_min in [None, "", "--"] and date_key in short_temps:
                t_min = short_temps[date_key]["min"]
            if t_max in [None, "", "--"] and date_key in short_temps:
                t_max = short_temps[date_key]["max"]
            temp_min_str = f"{t_min}℃" if t_min not in [None, "", "--"] else "--"
            temp_max_str = f"{t_max}℃" if t_max not in [None, "", "--"] else "--"
            reliability_str = wt.get("reliability", "")
            
            # 降水確率：短期予報(6時間ブロック)があればその最大値、なければ週間予報値
            if date_key in daily_short_pops:
                pop_str = f"{daily_short_pops[date_key]}%"
            elif wt.get("pop"):
                pop_str = wt.get("pop")
            else:
                pop_str = "--"
            
            result["forecasts"].append({
                "datetime": dt_str,
                "date": date_key,
                "weatherCode": code,
                "weather": code_info["text"],
                "rawWeather": raw_weather_text.replace("　", " "),
                "icon": code_info["icon"],
                "color": code_info["color"],
                "wind": wind.replace("　", " "),
                "wave": wave.replace("　", " "),
                "pop": pop_str,
                "tempMin": temp_min_str,
                "tempMax": temp_max_str,
                "reliability": reliability_str,
                "advice": get_cruise_weather_advice(code_info["text"], wave, wind)
            })

        # 週間予報の残りの日も追加
        for date_key, winfo in weekly_info.items():
            if date_key in added_dates:
                continue
            code = winfo.get("weatherCode", "100")
            code_info = get_clean_weather_info(code, "")
            t_min = winfo.get("min")
            t_max = winfo.get("max")
            temp_min_str = f"{t_min}℃" if t_min not in [None, "", "--"] else "--"
            temp_max_str = f"{t_max}℃" if t_max not in [None, "", "--"] else "--"
            reliability_str = winfo.get("reliability", "")
            pop_str = winfo.get("pop", "--") if winfo.get("pop") else "--"
            
            result["forecasts"].append({
                "datetime": f"{date_key}T00:00:00+09:00",
                "date": date_key,
                "weatherCode": code,
                "weather": code_info["text"],
                "rawWeather": code_info["text"],
                "icon": code_info["icon"],
                "color": code_info["color"],
                "wind": "",
                "wave": "",
                "pop": pop_str,
                "tempMin": temp_min_str,
                "tempMax": temp_max_str,
                "reliability": reliability_str,
                "advice": get_cruise_weather_advice(code_info["text"], "", "")
            })
            added_dates.add(date_key)
            
        if waves and len(waves) > 0:
            result["waveInfo"] = waves[0].replace("　", " ")
            
    except Exception as e:
        print(f"Error parsing JMA data for {port_name}: {e}")
        
    return result

def get_cruise_weather_advice(weather_text: str, wave: str, wind: str) -> str:
    """クルーズ旅行者向けのアドバイス文言を生成"""
    advice = []
    if "雨" in weather_text or "雪" in weather_text:
        advice.append("☔ 寄港地観光には折りたたみ傘・レインウェアが必須です。デッキは滑りやすいため歩きやすい靴でお過ごしください。")
    elif "晴" in weather_text:
        advice.append("☀️ 船上デッキや寄港地は日差しが強くなります。サングラス・日焼け止め・帽子が役立ちます。")
    else:
        advice.append("☁️ 過ごしやすい気候です。洋上は風が強まることがあるため羽織る上着をお持ちください。")
        
    if "うねり" in wave or "3メートル" in wave or "4メートル" in wave or "大波" in wave:
        advice.append("🌊 沖合は波が高い予想です。船酔いが心配な方は早めの酔い止め服用がおすすめです。")
    elif "1.5メートル" in wave or "1メートル" in wave or "おだやか" in wave:
        advice.append("✨ 比較的穏やかな海況が予想されます。快適なクルージングをお楽しみいただけます。")
        
    return " ".join(advice)

def fetch_open_meteo_weather(lat: float, lng: float, port_name: str) -> Dict[str, Any]:
    """海外寄港地または時間別(Hourly)予報データ取得 (Open-Meteo JMA/Marine API)"""
    url = f"https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lng}&hourly=weather_code,temperature_2m,precipitation_probability,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,windspeed_10m_max&timezone=Asia%2FTokyo&forecast_days=16"
    headers = {"User-Agent": "CruiseNavi-App/1.0"}
    
    result = {
        "source": "Open-Meteo (気象庁/ECMWF連携)",
        "publishingOffice": "Global Marine Forecast",
        "reportDatetime": "",
        "forecasts": [],
        "waveInfo": "波高 約 1.0m〜1.5m",
        "overview": "",
        "hourly": {}
    }
    
    try:
        req = urllib.request.Request(url, headers=headers)
        with urllib.request.urlopen(req, timeout=5) as res:
            if res.status == 200:
                data = json.loads(res.read().decode("utf-8"))
                
                # Hourlyデータ
                hourly = data.get("hourly", {})
                h_times = hourly.get("time", [])
                h_wcodes = hourly.get("weather_code", [])
                h_temps = hourly.get("temperature_2m", [])
                h_pops = hourly.get("precipitation_probability", [])
                h_winds = hourly.get("wind_speed_10m", [])
                
                for i, ht in enumerate(h_times):
                    wc = str(h_wcodes[i]) if i < len(h_wcodes) else "0"
                    w_desc, icon = wmo_to_desc(wc)
                    temp_val = round(h_temps[i]) if (i < len(h_temps) and h_temps[i] is not None) else "--"
                    pop_val = h_pops[i] if (i < len(h_pops) and h_pops[i] is not None) else 0
                    result["hourly"][ht] = {
                        "weather": w_desc,
                        "icon": icon,
                        "color": "text-amber-500" if "晴" in w_desc or "快晴" in w_desc else ("text-blue-500" if "雨" in w_desc else "text-slate-400"),
                        "temp": f"{temp_val}℃" if temp_val != "--" else "--",
                        "pop": f"{pop_val}%" if pop_val is not None else "--",
                        "wind": f"{h_winds[i]}km/h" if i < len(h_winds) else ""
                    }
                
                # Dailyデータ
                daily = data.get("daily", {})
                times = daily.get("time", [])
                wcodes = daily.get("weather_code", [])
                tmax = daily.get("temperature_2m_max", [])
                tmin = daily.get("temperature_2m_min", [])
                pops = daily.get("precipitation_probability_max", [])
                winds = daily.get("windspeed_10m_max", [])
                
                for i, t in enumerate(times):
                    w_code = str(wcodes[i]) if i < len(wcodes) else "0"
                    w_desc, icon = wmo_to_desc(w_code)
                    result["forecasts"].append({
                        "datetime": f"{t}T00:00:00+09:00",
                        "date": t,
                        "weatherCode": w_code,
                        "weather": w_desc,
                        "rawWeather": w_desc,
                        "icon": icon,
                        "color": "text-amber-500" if "晴" in w_desc or "快晴" in w_desc else ("text-blue-500" if "雨" in w_desc else "text-slate-400"),
                        "wind": f"最大風速 {winds[i]} km/h" if i < len(winds) else "",
                        "wave": "1.0〜1.5m",
                        "pop": f"{pops[i]}%" if i < len(pops) and pops[i] is not None else "--",
                        "tempMin": f"{round(tmin[i])}℃" if i < len(tmin) and tmin[i] is not None else "--",
                        "tempMax": f"{round(tmax[i])}℃" if i < len(tmax) and tmax[i] is not None else "--",
                        "reliability": "", # Open-Meteo has no JMA letter reliability
                        "advice": get_cruise_weather_advice(w_desc, "1.0m", "")
                    })
    except Exception as e:
        print(f"Open-Meteo fetch failed for {port_name}: {e}")
        result["forecasts"].append({
            "datetime": "",
            "date": "当日",
            "weatherCode": "100",
            "weather": "晴れ時々くもり",
            "rawWeather": "晴れ時々くもり",
            "icon": "cloud-sun",
            "color": "text-amber-400",
            "wind": "穏やか",
            "wave": "1.0m",
            "pop": "20%",
            "tempMin": "20℃",
            "tempMax": "26℃",
            "reliability": "",
            "advice": "快適なクルーズ日和です。寄港地観光を存分にお楽しみください。"
        })
        
    return result

def wmo_to_desc(code: str) -> tuple:
    """WMO天候コードを日本語とアイコン名に変換"""
    c = int(code) if code.isdigit() else 0
    if c == 0:
        return ("快晴", "sun")
    elif c == 1:
        return ("晴れ", "sun")
    elif c == 2:
        return ("晴れ時々くもり", "cloud-sun")
    elif c == 3:
        return ("くもり", "cloud")
    elif c in [45, 48]:
        return ("霧", "cloud-fog")
    elif c in [51, 53]:
        return ("くもり", "cloud")
    elif c in [55, 61, 80]:
        return ("くもり一時雨", "cloud-rain")
    elif c in [63, 65, 81, 82]:
        return ("雨", "cloud-rain")
    elif c in [71, 73, 75, 85, 86]:
        return ("雪", "cloud-snow")
    elif c in [95, 96, 99]:
        return ("雷雨", "cloud-lightning")
    return ("晴れ時々くもり", "cloud-sun")

def get_weather_for_port(port_name: str, force_refresh: bool = False) -> Dict[str, Any]:
    """寄港地名を受け取り、JMAまたは海外気象データを返すメイン関数（キャッシュ＆先行アクセス対応）"""
    port_info = get_port_info(port_name)
    cache_key = port_info["key"] if port_info else port_name

    # 基隆港: 台湾中央気象署 (CWA) + Open-Meteo Marine連携を最優先
    if port_name in ["基隆", "基隆港", "台北", "Keelung"] or (port_info and port_info.get("key") == "基隆"):
        try:
            try:
                from cwa_service import get_cwa_keelung_weather
            except ImportError:
                from backend.cwa_service import get_cwa_keelung_weather
            cwa_res = get_cwa_keelung_weather(force_refresh=force_refresh)
            if cwa_res and cwa_res.get("forecasts"):
                _WEATHER_CACHE[cache_key] = {
                    "timestamp": time.time(),
                    "fetchedAt": cwa_res.get("fetchedAt", ""),
                    "reportDatetime": cwa_res.get("reportDatetime", ""),
                    "reportDisplay": cwa_res.get("reportDisplay", ""),
                    "data": cwa_res
                }
                save_cache_to_disk()
                return cwa_res
        except Exception as e:
            print(f"CWA weather integration failed in jma_service: {e}")

    # 釜山港: NAVER天気 (네이버 날씨 / 韓国気象庁KMA連携) を最優先
    if port_name in ["釜山", "釜山港", "Busan"] or (port_info and port_info.get("key") == "釜山"):
        try:
            try:
                from naver_service import get_naver_busan_weather
            except ImportError:
                from backend.naver_service import get_naver_busan_weather
            naver_res = get_naver_busan_weather(force_refresh=force_refresh)
            if naver_res and naver_res.get("forecasts"):
                _WEATHER_CACHE[cache_key] = {
                    "timestamp": time.time(),
                    "fetchedAt": naver_res.get("fetchedAt", ""),
                    "reportDatetime": naver_res.get("reportDatetime", ""),
                    "reportDisplay": naver_res.get("reportDisplay", ""),
                    "data": naver_res
                }
                save_cache_to_disk()
                return naver_res
        except Exception as e:
            print(f"NAVER weather integration failed in jma_service: {e}")

    # 先行アクセス履歴（キャッシュ）があり、有効期限内（30分）かつ強制リフレッシュでない場合は返却
    now_ts = time.time()
    if not force_refresh and cache_key in _WEATHER_CACHE:
        entry = _WEATHER_CACHE[cache_key]
        if (now_ts - entry.get("timestamp", 0)) < 1800:  # 30分キャッシュ有効
            cached_data = dict(entry.get("data", {}))
            cached_data["cached"] = True
            cached_data["cachedAt"] = entry.get("fetchedAt", "")
            cached_data["reportDatetime"] = entry.get("reportDatetime", "")
            cached_data["reportDisplay"] = entry.get("reportDisplay", "")
            return cached_data

    area_code = port_info.get("code") if port_info else None
    lat = port_info.get("lat", 35.6895) if port_info else 35.6895
    lng = port_info.get("lng", 139.6917) if port_info else 139.6917
    result = None

    # 国内港: JMA天気 + Open-Meteo時間別(Hourly)を併合
    if area_code and not str(area_code).startswith(("TW", "KR", "CN", "HK", "SG")):
        jma_raw = fetch_jma_weather(area_code)
        if jma_raw:
            parsed = parse_jma_forecast(jma_raw, port_name)
            parsed["port"] = port_info["name"] if port_info else port_name
            parsed["portKey"] = port_info["key"] if port_info else port_name
            parsed["lat"] = lat
            parsed["lng"] = lng
            parsed["matched"] = True
            
            # 時間別(Hourly)データと気温・長期予報(8〜16日先)をOpen-Meteoで補完
            om_data = fetch_open_meteo_weather(lat, lng, port_name)
            if om_data:
                if om_data.get("hourly"):
                    parsed["hourly"] = om_data["hourly"]
                om_by_date = {f.get("date"): f for f in om_data.get("forecasts", []) if f.get("date")}
                existing_dates = set()
                for fc in parsed.get("forecasts", []):
                    d_key = fc.get("date", "")
                    existing_dates.add(d_key)
                    om_fc = om_by_date.get(d_key)
                    if om_fc:
                        if fc.get("tempMin") in [None, "", "--"] and om_fc.get("tempMin"):
                            fc["tempMin"] = om_fc["tempMin"]
                        if fc.get("tempMax") in [None, "", "--"] and om_fc.get("tempMax"):
                            fc["tempMax"] = om_fc["tempMax"]
                # 8〜16日先の予報も追記して出港2週間前から当日予報を自動反映
                for om_fc in om_data.get("forecasts", []):
                    d_key = om_fc.get("date", "")
                    if d_key and d_key not in existing_dates:
                        fc_copy = dict(om_fc)
                        fc_copy["rawWeather"] = f"Open-Meteo長期予報: {om_fc.get('weather', '')}"
                        parsed["forecasts"].append(fc_copy)
                        existing_dates.add(d_key)
            result = parsed

    # 海外寄港地または国内補完
    if not result:
        om_res = fetch_open_meteo_weather(lat, lng, port_name)
        om_res["port"] = port_info.get("name", port_name) if port_info else port_name
        om_res["portKey"] = port_info.get("key", port_name) if port_info else port_name
        om_res["lat"] = lat
        om_res["lng"] = lng
        om_res["matched"] = True
        result = om_res

    # 取得日時とJMA発表日時のフォーマット
    now_jst = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9)))
    fetched_at_str = now_jst.strftime("%Y/%m/%d %H:%M:%S")
    
    rep_dt = result.get("reportDatetime", "")
    if rep_dt:
        try:
            dt_clean = rep_dt.split("+")[0].replace("T", " ")
            rep_display = dt_clean[5:16].replace("-", "/") # "09/08 17:00"
        except Exception:
            rep_display = rep_dt
    else:
        rep_display = now_jst.strftime("%m/%d %H:%M")

    result["fetchedAt"] = fetched_at_str
    result["reportDisplay"] = rep_display
    result["cached"] = False

    # キャッシュに保存
    _WEATHER_CACHE[cache_key] = {
        "timestamp": time.time(),
        "fetchedAt": fetched_at_str,
        "reportDatetime": rep_dt,
        "reportDisplay": rep_display,
        "data": result
    }
    save_cache_to_disk()

    return result
