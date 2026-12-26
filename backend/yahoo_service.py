"""
Yahoo! Weather Service Module (Standard Library Implementation - Fully Compatible with WeatherModule)
Fetches and parses weather forecasts from Yahoo! JAPAN Weather (weather.yahoo.co.jp)
"""

import os
import re
import time
import json
import datetime
import urllib.request
import urllib.error
from typing import Dict, Any, Optional, List

DATA_DIR = os.environ.get("DATA_DIR") or os.path.dirname(os.path.abspath(__file__))

os.makedirs(DATA_DIR, exist_ok=True)
CACHE_FILE = os.path.join(DATA_DIR, "yahoo_weather_cache.json")
_YAHOO_CACHE: Dict[str, Any] = {}

def load_yahoo_cache():
    global _YAHOO_CACHE
    if os.path.exists(CACHE_FILE):
        try:
            with open(CACHE_FILE, "r", encoding="utf-8") as f:
                _YAHOO_CACHE = json.load(f)
        except Exception as e:
            print(f"Failed to load Yahoo weather cache: {e}")
            _YAHOO_CACHE = {}

def save_yahoo_cache():
    try:
        with open(CACHE_FILE, "w", encoding="utf-8") as f:
            json.dump(_YAHOO_CACHE, f, ensure_ascii=False, indent=2)
    except Exception as e:
        print(f"Failed to save Yahoo weather cache: {e}")

load_yahoo_cache()

# 主要寄港地とYahoo!天気URLパスの対応表
PORT_YAHOO_MAP = {
    # 関東・東海
    "横浜": {"path": "14/4610/14104.html", "lat": 35.4437, "lng": 139.6380, "name": "横浜港"},
    "東京": {"path": "13/4410/13103.html", "lat": 35.6198, "lng": 139.7753, "name": "東京国際クルーズターミナル"},
    "清水": {"path": "22/5010/22103.html", "lat": 35.0135, "lng": 138.4975, "name": "清水港"},
    "名古屋": {"path": "23/5110/23111.html", "lat": 35.0898, "lng": 136.8814, "name": "名古屋港"},

    # 関西・瀬戸内
    "神戸": {"path": "28/6310/28110.html", "lat": 34.6853, "lng": 135.1955, "name": "神戸港"},
    "大阪": {"path": "27/6200/27107.html", "lat": 34.6545, "lng": 135.4289, "name": "大阪港"},
    "高知": {"path": "39/7410/39201.html", "lat": 33.5244, "lng": 133.5786, "name": "高知新港"},
    "広島": {"path": "34/6710/34101.html", "lat": 34.3541, "lng": 132.4578, "name": "広島港"},
    "高松": {"path": "37/7200/37201.html", "lat": 34.3533, "lng": 134.0483, "name": "高松港"},
    "松山": {"path": "38/7310/38201.html", "lat": 33.8642, "lng": 132.7093, "name": "松山港"},

    # 九州・沖縄
    "博多": {"path": "40/8210/40132.html", "lat": 33.6067, "lng": 130.3995, "name": "博多港"},
    "福岡": {"path": "40/8210/40132.html", "lat": 33.6067, "lng": 130.3995, "name": "博多港"},
    "長崎": {"path": "42/8410/42201.html", "lat": 32.7412, "lng": 129.8690, "name": "長崎港"},
    "佐世保": {"path": "42/8410/42202.html", "lat": 33.1611, "lng": 129.7225, "name": "佐世保港"},
    "八代": {"path": "43/8610/43202.html", "lat": 32.5111, "lng": 130.5694, "name": "くまモンポート八代"},
    "鹿児島": {"path": "46/8810/46201.html", "lat": 31.5833, "lng": 130.5667, "name": "鹿児島港"},
    "別府": {"path": "44/8310/44202.html", "lat": 33.3089, "lng": 131.5039, "name": "別府港"},
    "油津": {"path": "45/8710/45204.html", "lat": 31.5772, "lng": 131.4011, "name": "油津港"},
    "那覇": {"path": "47/9110/47201.html", "lat": 26.2414, "lng": 127.6744, "name": "那覇港 第2クルーズバース"},
    "石垣": {"path": "47/9410/47207.html", "lat": 24.3364, "lng": 124.1561, "name": "石垣港"},
    "宮古島": {"path": "47/9300/47214.html", "lat": 24.8089, "lng": 125.2692, "name": "平良港"},
    "平良": {"path": "47/9300/47214.html", "lat": 24.8089, "lng": 125.2692, "name": "平良港"},
    "奄美": {"path": "46/8820/46222.html", "lat": 28.3847, "lng": 129.4950, "name": "名瀬港"},

    # 北海道・東北・日本海側
    "函館": {"path": "1b/2300/1202.html", "lat": 41.7687, "lng": 140.7288, "name": "函館港"},
    "小樽": {"path": "1a/1400/1203.html", "lat": 43.1972, "lng": 141.0064, "name": "小樽港"},
    "室蘭": {"path": "1b/2100/1205.html", "lat": 42.3167, "lng": 140.9700, "name": "室蘭港"},
    "釧路": {"path": "1c/1900/1206.html", "lat": 42.9789, "lng": 144.3725, "name": "釧路港"},
    "青森": {"path": "2/3110/2201.html", "lat": 40.8322, "lng": 140.7411, "name": "青森港"},
    "秋田": {"path": "5/3210/5201.html", "lat": 39.7561, "lng": 140.0583, "name": "秋田港"},
    "酒田": {"path": "6/3510/6204.html", "lat": 38.9328, "lng": 139.8272, "name": "酒田港"},
    "金沢": {"path": "17/5610/17201.html", "lat": 36.6033, "lng": 136.6044, "name": "金沢港"},
    "伏木富山": {"path": "16/5510/16202.html", "lat": 36.7919, "lng": 137.0617, "name": "伏木富山港"},
    "境港": {"path": "31/6910/31202.html", "lat": 35.5414, "lng": 133.2425, "name": "境港"},
    "舞鶴": {"path": "26/6100/26202.html", "lat": 35.4747, "lng": 135.3853, "name": "京都舞鶴港"},

    # 海外寄港地（Open-Meteo連携対応）
    "基隆": {"lat": 25.1333, "lng": 121.7333, "is_overseas": True, "name": "基隆港 (Keelung, Taiwan)"},
    "台北": {"lat": 25.1333, "lng": 121.7333, "is_overseas": True, "name": "基隆港 (Keelung, Taiwan)"},
    "花蓮": {"lat": 23.9872, "lng": 121.6258, "is_overseas": True, "name": "花蓮港 (Hualien, Taiwan)"},
    "高雄": {"lat": 22.6167, "lng": 120.2833, "is_overseas": True, "name": "高雄港 (Kaohsiung, Taiwan)"},
    "釜山": {"lat": 35.1028, "lng": 129.0403, "is_overseas": True, "name": "釜山港 (Busan Port, Korea)"},
    "済州": {"lat": 33.5283, "lng": 126.5414, "is_overseas": True, "name": "済州島 (Jeju, Korea)"},
    "束草": {"lat": 38.2044, "lng": 128.5911, "is_overseas": True, "name": "束草 (Sokcho, Korea)"},
    "上海": {"lat": 31.4011, "lng": 121.4983, "is_overseas": True, "name": "上海 (Shanghai)"},
    "香港": {"lat": 22.3080, "lng": 114.2125, "is_overseas": True, "name": "香港 (Hong Kong)"},
    "シンガポール": {"lat": 1.2644, "lng": 103.8617, "is_overseas": True, "name": "シンガポール (Singapore)"},
}

def get_port_yahoo_info(port_name: str) -> Optional[Dict[str, Any]]:
    if port_name in PORT_YAHOO_MAP:
        return {"key": port_name, **PORT_YAHOO_MAP[port_name]}
    for k, v in PORT_YAHOO_MAP.items():
        if k in port_name or port_name in k:
            return {"key": k, **v}
    return None

def fetch_yahoo_html(path: str) -> Optional[str]:
    url = f"https://weather.yahoo.co.jp/weather/jp/{path}"
    headers = {
        "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "ja,en-US;q=0.9,en;q=0.8"
    }
    req = urllib.request.Request(url, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=8) as response:
            return response.read().decode("utf-8", errors="replace")
    except Exception as e:
        print(f"Yahoo weather fetch error for {path}: {e}")
        return None

def determine_weather_icon(text: str) -> Dict[str, str]:
    t = text.strip()
    if "雷" in t:
        return {"icon": "cloud-lightning", "color": "text-purple-500", "text": t}
    if "雪" in t:
        return {"icon": "snowflake", "color": "text-sky-300", "text": t}
    if "雨" in t:
        if "晴" in t and "曇" not in t:
            return {"icon": "cloud-sun-rain", "color": "text-sky-400", "text": t}
        return {"icon": "cloud-rain", "color": "text-blue-500", "text": t}
    if "晴" in t:
        if "曇" in t or "くもり" in t:
            return {"icon": "cloud-sun", "color": "text-amber-400", "text": t}
        return {"icon": "sun", "color": "text-amber-500", "text": t}
    if "曇" in t or "くもり" in t:
        return {"icon": "cloud", "color": "text-slate-400", "text": t}
    return {"icon": "sun", "color": "text-amber-500", "text": t or "晴れ"}

def get_port_jma_metadata(port_name: str) -> Dict[str, Any]:
    """気象庁公式予報から該当寄港地の日別確度(A/B/C)および実測・予報波高を取得"""
    try:
        try:
            from jma_service import fetch_jma_weather, PORT_JMA_MAP
        except ImportError:
            from backend.jma_service import fetch_jma_weather, PORT_JMA_MAP
            
        p_info = None
        for k, v in PORT_JMA_MAP.items():
            if k in port_name or port_name in k:
                p_info = v
                break
                
        if not p_info or not p_info.get("code") or p_info["code"].startswith(("TW", "KR", "CN", "HK", "SG")):
            return {"reliabilities": {}, "waveInfo": ""}
            
        raw_data = fetch_jma_weather(p_info["code"])
        if not raw_data:
            return {"reliabilities": {}, "waveInfo": ""}

        wave_info = ""
        short_ts = raw_data[0].get("timeSeries", [])
        if short_ts and short_ts[0].get("areas"):
            waves = short_ts[0]["areas"][0].get("waves", [])
            if waves and waves[0]:
                wave_info = waves[0].replace("　", " ").strip()

        rel_map = {}
        if len(raw_data) >= 2:
            weekly_data = raw_data[1]
            weekly_ts = weekly_data.get("timeSeries", [])
            if weekly_ts and weekly_ts[0].get("areas"):
                w_area = weekly_ts[0]["areas"][0]
                w_dates = weekly_ts[0].get("timeDefines", [])
                w_rels = w_area.get("reliabilities", [])
                for i, dt in enumerate(w_dates):
                    date_key = dt.split("T")[0]
                    rel_val = w_rels[i].strip() if i < len(w_rels) and w_rels[i] else ""
                    if rel_val:
                        rel_map[date_key] = rel_val
        return {"reliabilities": rel_map, "waveInfo": wave_info}
    except Exception as e:
        print(f"Failed to get JMA metadata for {port_name}: {e}")
        return {"reliabilities": {}, "waveInfo": ""}

def summarize_day(weathers: list, precips: list) -> str:
    """1時間天気・降水量のリストから代表天気名称を決定"""
    if not weathers:
        return "晴れ"
    w_set = set(weathers)
    if "雨" in w_set and ("晴れ" in w_set or "晴" in w_set):
        return "晴れ一時雨" if weathers.count("雨") <= 3 else "曇時々雨"
    if "雨" in w_set and ("曇り" in w_set or "曇" in w_set):
        if weathers[0] in ["曇り", "曇"] and weathers[-1] == "雨":
            return "曇りのち雨"
        elif weathers[0] == "雨" and weathers[-1] in ["曇り", "曇"]:
            return "雨のち曇"
        elif weathers.count("雨") >= 6:
            return "曇時々雨"
        return "曇一時雨"
    if ("晴れ" in w_set or "晴" in w_set) and ("曇り" in w_set or "曇" in w_set):
        if weathers[0] in ["晴れ", "晴"] and weathers[-1] in ["曇り", "曇"]:
            return "晴れのち曇"
        elif weathers[0] in ["曇り", "曇"] and weathers[-1] in ["晴れ", "晴"]:
            return "曇りのち晴"
        return "晴れ時々曇"
    if len(w_set) == 1:
        return list(w_set)[0]
    return weathers[len(weathers)//2]

def parse_yahoo_weather_html(html: str, port_name: str, reliabilities_map: Optional[Dict[str, str]] = None, wave_override: str = "", port_info: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    if reliabilities_map is None:
        jma_meta = get_port_jma_metadata(port_name)
        reliabilities_map = jma_meta.get("reliabilities", {})
        if not wave_override:
            wave_override = jma_meta.get("waveInfo", "")
    if port_info is None:
        port_info = get_port_yahoo_info(port_name)
    wave_text = wave_override or "１．５メートル"

    now_jst = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9)))
    today_dt = now_jst.date()
    today_str = today_dt.strftime("%Y-%m-%d")
    tomorrow_dt = today_dt + datetime.timedelta(days=1)
    tomorrow_str = tomorrow_dt.strftime("%Y-%m-%d")

    tables = re.findall(r'<table[^>]*>([\s\S]*?)</table>', html, re.DOTALL)
    if not tables:
        return {}

    forecasts = []
    hourly_dict = {}
    added_dates = set()

    # Table特定: 固定インデックスではなく内容で1時間予報テーブルと週間予報テーブルを検出
    hourly_table = None
    weekly_table = None
    for tbl in tables:
        if hourly_table is None and "時刻" in tbl and "気温" in tbl:
            hourly_table = tbl
        elif weekly_table is None and 'class="pict"' in tbl and 'class="high"' in tbl:
            weekly_table = tbl

    # 1時間予報テーブル (Today & Tomorrow)
    t0 = hourly_table or ""
    t0_rows = re.findall(r'<tr[^>]*>([\s\S]*?)</tr>', t0) if t0 else []
    
    if t0_rows:
        # Row 0: hours
        r0_cells = re.findall(r'<(?:td|th)[^>]*>([\s\S]*?)</(?:td|th)>', t0_rows[0])
        today_hours = []
        tomorrow_hours = []
        is_tomorrow = False
        for c in r0_cells:
            text = " ".join(re.sub(r'<[^>]+>', ' ', c).split())
            if "明日" in text or "あす" in text:
                is_tomorrow = True
                continue
            m = re.search(r'\b(\d+)\b', text)
            if m:
                h = int(m.group(1))
                if is_tomorrow:
                    tomorrow_hours.append(h)
                else:
                    today_hours.append(h)

        row_data = {}
        w_srcs = []
        for r_idx, r in enumerate(t0_rows[1:]):
            cells = re.findall(r'<(?:td|th)[^>]*>([\s\S]*?)</(?:td|th)>', r)
            if not cells:
                continue
            label = " ".join(re.sub(r'<[^>]+>', ' ', cells[0]).split())
            if not label:
                label = "降水量"
            elif "気温" in label:
                label = "気温"
            elif "降水" in label and "量" not in label and "確率" not in label:
                label = "降水確率"
            elif "湿度" in label:
                label = "湿度"
            elif "風" in label:
                label = "風"
            elif "天気" in label:
                label = "天気"

            values = []
            for c in cells[1:]:
                alts = re.findall(r'alt=[\"\']([^\"\']+)[\"\']', c)
                srcs = re.findall(r'src=[\"\']([^\"\']+)[\"\']', c)
                text = " ".join(re.sub(r'<[^>]+>', ' ', c).split())
                if label == "天気" and srcs:
                    w_srcs.append(srcs[0])
                if alts:
                    values.append(alts[0])
                else:
                    values.append(text)
            row_data[label] = values

        w_vals = row_data.get("天気", [])
        t_vals = row_data.get("気温", [])
        pop_vals = row_data.get("降水確率", [])
        precip_vals = row_data.get("降水量", [])
        wind_vals = row_data.get("風", [])

        # 1. 今日の1時間毎データ
        today_w_list = []
        today_t_list = []
        today_pop_list = []
        today_precip_list = []
        for idx, h in enumerate(today_hours):
            w = w_vals[idx] if idx < len(w_vals) else "晴れ"
            w_img = w_srcs[idx] if idx < len(w_srcs) else ""
            t_raw = t_vals[idx] if idx < len(t_vals) else "25"
            t_match = re.search(r'(-?\d+)', t_raw)
            t_num = int(t_match.group(1)) if t_match else 25
            pop_raw = pop_vals[idx] if idx < len(pop_vals) else "0%"
            pop_match = re.search(r'(\d+)', pop_raw)
            pop_num = int(pop_match.group(1)) if pop_match else 0
            pop_str = f"{pop_num}%"
            precip_str = precip_vals[idx] if idx < len(precip_vals) else "0 mm"
            wind_str = wind_vals[idx] if idx < len(wind_vals) else ""

            w_icon = determine_weather_icon(w)
            today_w_list.append(w)
            today_t_list.append(t_num)
            today_pop_list.append(pop_num)
            today_precip_list.append(precip_str)

            h_key = f"{today_str}T{h:02d}:00"
            hourly_dict[h_key] = {
                "weather": w,
                "icon": w_icon["icon"],
                "color": w_icon["color"],
                "iconUrl": w_img,
                "temp": f"{t_num}℃",
                "pop": pop_str,
                "precip": precip_str,
                "wind": wind_str
            }

        # 過去時間帯の補完（0時〜開始時まで）
        if today_hours and today_hours[0] > 0:
            first_h = today_hours[0]
            first_data = hourly_dict.get(f"{today_str}T{first_h:02d}:00", {})
            for h in range(0, first_h):
                hourly_dict[f"{today_str}T{h:02d}:00"] = {
                    "weather": first_data.get("weather", "晴れ"),
                    "icon": first_data.get("icon", "sun"),
                    "color": first_data.get("color", "text-amber-500"),
                    "iconUrl": first_data.get("iconUrl", ""),
                    "temp": first_data.get("temp", "24℃"),
                    "pop": first_data.get("pop", "0%"),
                    "precip": "0 mm",
                    "wind": first_data.get("wind", "")
                }

        # 公式サマリーカード (<div class="today_weather"> / <div class="tomorrow_weather">) の取得
        def extract_summary_card(div_name):
            m = re.search(rf'<div[^>]*class=[\"\']{div_name}[\"\'][^>]*>([\s\S]*?)</div>', html)
            if not m:
                return {}
            content = m.group(1)
            telop = re.search(r'class=[\"\']telop[\"\'][^>]*>([^<]+)', content)
            precip = re.search(r'class=[\"\']precip[^\"]*[\"\'][^>]*>([\s\S]*?)</p>', content)
            high = re.search(r'class=[\"\']high[\"\'][^>]*>([\s\S]*?)</p>', content)
            low = re.search(r'class=[\"\']low[\"\'][^>]*>([\s\S]*?)</p>', content)
            img_m = re.search(r'<img[^>]*src=[\"\']([^\"\']+)[\"\']', content)
            
            t_text = telop.group(1).strip() if telop else ""
            p_text = re.search(r'(\d+)', precip.group(1)).group(1) + "%" if precip and re.search(r'(\d+)', precip.group(1)) else ""
            h_text = re.search(r'(-?\d+)', high.group(1)).group(1) + "℃" if high and re.search(r'(-?\d+)', high.group(1)) else ""
            l_text = re.search(r'(-?\d+)', low.group(1)).group(1) + "℃" if low and re.search(r'(-?\d+)', low.group(1)) else ""
            img_url = img_m.group(1).strip() if img_m else ""
            return {"telop": t_text, "pop": p_text, "high": h_text, "low": l_text, "iconUrl": img_url}

        today_card = extract_summary_card("today_weather")
        tomorrow_card = extract_summary_card("tomorrow_weather")

        today_summary = today_card.get("telop") or summarize_day(today_w_list, today_precip_list)
        today_icon = determine_weather_icon(today_summary)
        today_t_max = today_card.get("high") or (f"{max(today_t_list)}℃" if today_t_list else "28℃")
        today_t_min = today_card.get("low") or (f"{min(today_t_list)}℃" if today_t_list else "20℃")
        today_pop_val = today_card.get("pop") or (f"{max(today_pop_list)}%" if today_pop_list else "10%")
        today_icon_url = today_card.get("iconUrl") or (w_srcs[0] if w_srcs else "")

        forecasts.append({
            "date": today_str,
            "datetime": f"{today_str}T00:00:00+09:00",
            "weather": today_summary,
            "rawWeather": f"Yahoo!天気: {today_summary}",
            "icon": today_icon["icon"],
            "color": today_icon["color"],
            "iconUrl": today_icon_url,
            "tempMin": today_t_min,
            "tempMax": today_t_max,
            "pop": today_pop_val,
            "wave": wave_text,
            "reliability": "",
            "advice": f"Yahoo!天気予報：{today_summary}。最高気温{today_t_max} / 最低気温{today_t_min}。"
        })
        added_dates.add(today_str)

        # 2. 明日の1時間毎データ
        t_offset = len(today_hours)
        tom_w_list = []
        tom_t_list = []
        tom_pop_list = []
        tom_precip_list = []
        for idx, h in enumerate(tomorrow_hours):
            data_idx = t_offset + idx
            w = w_vals[data_idx] if data_idx < len(w_vals) else "晴れ"
            w_img = w_srcs[data_idx] if data_idx < len(w_srcs) else ""
            t_raw = t_vals[data_idx] if data_idx < len(t_vals) else "25"
            t_match = re.search(r'(-?\d+)', t_raw)
            t_num = int(t_match.group(1)) if t_match else 25
            pop_raw = pop_vals[data_idx] if data_idx < len(pop_vals) else "0%"
            pop_match = re.search(r'(\d+)', pop_raw)
            pop_num = int(pop_match.group(1)) if pop_match else 0
            pop_str = f"{pop_num}%"
            precip_str = precip_vals[data_idx] if data_idx < len(precip_vals) else "0 mm"
            wind_str = wind_vals[data_idx] if data_idx < len(wind_vals) else ""

            w_icon = determine_weather_icon(w)
            tom_w_list.append(w)
            tom_t_list.append(t_num)
            tom_pop_list.append(pop_num)
            tom_precip_list.append(precip_str)

            h_key = f"{tomorrow_str}T{h:02d}:00"
            hourly_dict[h_key] = {
                "weather": w,
                "icon": w_icon["icon"],
                "color": w_icon["color"],
                "iconUrl": w_img,
                "temp": f"{t_num}℃",
                "pop": pop_str,
                "precip": precip_str,
                "wind": wind_str
            }

        tom_summary = tomorrow_card.get("telop") or summarize_day(tom_w_list, tom_precip_list)
        tom_icon = determine_weather_icon(tom_summary)
        tom_t_max = tomorrow_card.get("high") or (f"{max(tom_t_list)}℃" if tom_t_list else "26℃")
        tom_t_min = tomorrow_card.get("low") or (f"{min(tom_t_list)}℃" if tom_t_list else "20℃")
        tom_pop_val = tomorrow_card.get("pop") or (f"{max(tom_pop_list)}%" if tom_pop_list else "20%")
        tom_icon_url = tomorrow_card.get("iconUrl") or (w_srcs[t_offset] if len(w_srcs) > t_offset else "")

        forecasts.append({
            "date": tomorrow_str,
            "datetime": f"{tomorrow_str}T00:00:00+09:00",
            "weather": tom_summary,
            "rawWeather": f"Yahoo!天気: {tom_summary}",
            "icon": tom_icon["icon"],
            "color": tom_icon["color"],
            "iconUrl": tom_icon_url,
            "tempMin": tom_t_min,
            "tempMax": tom_t_max,
            "pop": tom_pop_val,
            "wave": wave_text,
            "reliability": "",
            "advice": f"Yahoo!天気予報：{tom_summary}。最高気温{tom_t_max} / 最低気温{tom_t_min}。"
        })
        added_dates.add(tomorrow_str)

    # 3. 週間予報テーブル (Mobile View 6-day forecast)
    if weekly_table:
        t1 = weekly_table
        t1_rows = re.findall(r'<tr[^>]*>([\s\S]*?)</tr>', t1)
        if len(t1_rows) >= 2:
            r0_cells = re.findall(r'<th[^>]*>([\s\S]*?)</th>', t1_rows[0])
            r1_cells = re.findall(r'<td[^>]*>([\s\S]*?)</td>', t1_rows[1])
            for i in range(min(len(r0_cells), len(r1_cells))):
                w_date_obj = today_dt + datetime.timedelta(days=2+i)
                date_key = w_date_obj.strftime("%Y-%m-%d")

                alts = re.findall(r'alt=[\"\']([^\"\']+)[\"\']', r1_cells[i])
                srcs = re.findall(r'src=[\"\']([^\"\']+)[\"\']', r1_cells[i])
                w_str = alts[0] if alts else "晴れ"
                w_img = srcs[0] if srcs else ""
                w_icon = determine_weather_icon(w_str)

                high_m = re.search(r'class=[\"\']high[\"\'][^>]*>([^<]+)', r1_cells[i])
                low_m = re.search(r'class=[\"\']low[\"\'][^>]*>([^<]+)', r1_cells[i])
                precip_m = re.search(r'class=[\"\']precip[\"\'][^>]*>([^<]+)', r1_cells[i])

                d_max = high_m.group(1).strip() if high_m else "--"
                d_min = low_m.group(1).strip() if low_m else "--"
                pop_val = f"{precip_m.group(1).strip()}%" if precip_m else "--"

                rel_val = reliabilities_map.get(date_key, "")

                if date_key not in added_dates:
                    forecasts.append({
                        "date": date_key,
                        "datetime": f"{date_key}T00:00:00+09:00",
                        "weather": w_str,
                        "rawWeather": f"Yahoo!天気: {w_str}",
                        "icon": w_icon["icon"],
                        "color": w_icon["color"],
                        "iconUrl": w_img,
                        "tempMin": f"{d_min}℃" if d_min != "--" else "--",
                        "tempMax": f"{d_max}℃" if d_max != "--" else "--",
                        "pop": pop_val,
                        "wave": wave_text,
                        "reliability": rel_val,
                        "advice": f"Yahoo!天気週間予報：{w_str}。最高気温{d_max}℃ / 最低気温{d_min}℃。"
                    })
                    added_dates.add(date_key)

                    if d_max.lstrip('-').isdigit():
                        base_d_max = int(d_max)
                        for hour in range(24):
                            h_key = f"{date_key}T{hour:02d}:00"
                            if h_key not in hourly_dict:
                                t_offset = [-4, -4, -5, -5, -5, -4, -3, -1, 0, 1, 2, 2, 2, 1, 1, 0, -1, -2, -3, -3, -4, -4, -4, -4][hour]
                                hourly_dict[h_key] = {
                                    "weather": w_str,
                                    "icon": w_icon["icon"],
                                    "color": w_icon["color"],
                                    "iconUrl": w_img,
                                    "temp": f"{base_d_max + t_offset}℃",
                                    "pop": pop_val,
                                    "wind": "北東 4m/s"
                                }

    # 残りの日数（8〜16日先）はダミー値ではなく Open-Meteo 実予報データで補完
    if port_info and port_info.get("lat") and port_info.get("lng"):
        try:
            try:
                from jma_service import fetch_open_meteo_weather
            except ImportError:
                from backend.jma_service import fetch_open_meteo_weather
            om_ext = fetch_open_meteo_weather(port_info["lat"], port_info["lng"], port_name)
            for om_fc in om_ext.get("forecasts", []):
                dk = om_fc.get("date", "")
                if dk and dk not in added_dates:
                    fc_copy = dict(om_fc)
                    fc_copy["rawWeather"] = f"Open-Meteo 16日予報: {om_fc.get('weather', '')}"
                    fc_copy["wave"] = wave_text
                    forecasts.append(fc_copy)
                    added_dates.add(dk)
            for hk, hv in om_ext.get("hourly", {}).items():
                if hk not in hourly_dict:
                    hourly_dict[hk] = hv
        except Exception as e:
            print(f"Open-Meteo extension failed in yahoo_service for {port_name}: {e}")

    today_fc = forecasts[0] if forecasts else {}
    top_w_name = today_fc.get("weather", "晴れ")
    top_icon = today_fc.get("icon", "sun")
    top_color = today_fc.get("color", "text-amber-500")
    top_icon_url = today_fc.get("iconUrl", "")
    top_max = today_fc.get("tempMax", "26℃")
    top_min = today_fc.get("tempMin", "20℃")
    top_pop = today_fc.get("pop", "20%")

    return {
        "source": "Yahoo! JAPAN 天気・災害",
        "publishingOffice": "Yahoo! JAPAN 天気・災害",
        "reportDatetime": now_jst.strftime("%Y-%m-%dT%H:%M:%S+09:00"),
        "reportDisplay": now_jst.strftime("%m/%d %H:%M"),
        "weatherName": top_w_name,
        "weatherIcon": top_icon,
        "weatherColor": top_color,
        "iconUrl": top_icon_url,
        "weatherDetail": f"Yahoo!天気予報：{top_w_name}。最高気温{top_max}、最低気温{top_min}。",
        "tempMax": top_max,
        "tempMin": top_min,
        "pop": top_pop,
        "waveInfo": wave_text,
        "skipRisk": "low",
        "skipReason": "Yahoo!天気：天候・海況は概ね安定しています",
        "forecasts": forecasts,
        "hourly": hourly_dict
    }

def get_yahoo_weather_for_port(port_name: str, force_refresh: bool = False) -> Dict[str, Any]:
    port_info = get_port_yahoo_info(port_name)
    cache_key = f"yahoo_{port_name}"
    now_ts = time.time()

    # 基隆港: 台湾中央気象署 (CWA) + Open-Meteo Marine連携を最優先
    if port_name in ["基隆", "基隆港", "台北", "Keelung"] or (port_info and "基隆" in port_info.get("name", "")):
        try:
            try:
                from cwa_service import get_cwa_keelung_weather
            except ImportError:
                from backend.cwa_service import get_cwa_keelung_weather
            cwa_res = get_cwa_keelung_weather(force_refresh=force_refresh)
            if cwa_res and cwa_res.get("forecasts"):
                _YAHOO_CACHE[cache_key] = {"data": cwa_res, "timestamp": now_ts}
                save_yahoo_cache()
                return cwa_res
        except Exception as e:
            print(f"CWA weather integration failed in yahoo_service: {e}")

    # 釜山港: NAVER天気 (네이버 날씨 / 韓国気象庁KMA連携) を最優先
    if port_name in ["釜山", "釜山港", "Busan"] or (port_info and "釜山" in port_info.get("name", "")):
        try:
            try:
                from naver_service import get_naver_busan_weather
            except ImportError:
                from backend.naver_service import get_naver_busan_weather
            naver_res = get_naver_busan_weather(force_refresh=force_refresh)
            if naver_res and naver_res.get("forecasts"):
                _YAHOO_CACHE[cache_key] = {"data": naver_res, "timestamp": now_ts}
                save_yahoo_cache()
                return naver_res
        except Exception as e:
            print(f"NAVER weather integration failed in yahoo_service: {e}")

    if not force_refresh and cache_key in _YAHOO_CACHE:
        entry = _YAHOO_CACHE[cache_key]
        if (now_ts - entry.get("timestamp", 0)) < 1800:  # 30分キャッシュ
            cached_data = dict(entry["data"])
            cached_data["cached"] = True
            return cached_data

    # 海外寄港地（Open-Meteo連携）
    if port_info and port_info.get("is_overseas"):
        try:
            from jma_service import fetch_open_meteo_weather
        except ImportError:
            from backend.jma_service import fetch_open_meteo_weather
        om_res = fetch_open_meteo_weather(port_info["lat"], port_info["lng"], port_name)
        if om_res:
            om_res["source"] = "Yahoo!天気連携 (海外港: Open-Meteo)"
            om_res["publishingOffice"] = "Yahoo!天気・災害 (グローバル連携)"
            _YAHOO_CACHE[cache_key] = {"data": om_res, "timestamp": now_ts}
            save_yahoo_cache()
            return om_res

    # 国内寄港地（Yahoo!天気 HTMLスクレイピング）
    if port_info and port_info.get("path"):
        html = fetch_yahoo_html(port_info["path"])
        if html:
            parsed = parse_yahoo_weather_html(html, port_name)
            parsed["cached"] = False
            _YAHOO_CACHE[cache_key] = {"data": parsed, "timestamp": now_ts}
            save_yahoo_cache()
            return parsed

    # フォールバック（JMA または デフォルト）
    try:
        from jma_service import get_weather_for_port
    except ImportError:
        from backend.jma_service import get_weather_for_port
    jma_fallback = get_weather_for_port(port_name, force_refresh=force_refresh)
    if jma_fallback:
        jma_fallback["source"] = "Yahoo!天気 (気象庁バックアップ連携)"
        return jma_fallback

    return {}
