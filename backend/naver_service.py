"""
NAVER Weather Service Module (Busan Port Dedicated Integration)
Fetches and parses real-time weather forecasts from NAVER Weather (weather.naver.com / Korea Meteorological Administration KMA)
"""

import os
import time
import datetime
import json
import urllib.request
import urllib.error
from typing import Dict, Any, Optional

DATA_DIR = os.environ.get("DATA_DIR") or os.path.dirname(os.path.abspath(__file__))

os.makedirs(DATA_DIR, exist_ok=True)
NAVER_CACHE_FILE = os.path.join(DATA_DIR, "naver_weather_cache.json")
_NAVER_CACHE: Dict[str, Any] = {}

def load_naver_cache():
    global _NAVER_CACHE
    if os.path.exists(NAVER_CACHE_FILE):
        try:
            with open(NAVER_CACHE_FILE, "r", encoding="utf-8") as f:
                _NAVER_CACHE = json.load(f)
        except Exception as e:
            print(f"Failed to load NAVER weather cache: {e}")
            _NAVER_CACHE = {}

def save_naver_cache():
    try:
        with open(NAVER_CACHE_FILE, "w", encoding="utf-8") as f:
            json.dump(_NAVER_CACHE, f, ensure_ascii=False, indent=2)
    except Exception as e:
        print(f"Failed to save NAVER weather cache: {e}")

load_naver_cache()

# 韓国語の天候テキストおよびコードから日本語テキスト・SVGアイコン・カラーを判定
def parse_naver_weather_text(w_txt: str, w_cd: str = "") -> tuple:
    txt = str(w_txt or "").strip()
    cd = str(w_cd or "").strip()

    if "천둥" in txt or "번개" in txt or "뇌우" in txt:
        return "雷雨", "cloud-lightning", "text-blue-600"
    elif "눈" in txt:
        if "비" in txt:
            return "みぞれ", "cloud-snow", "text-cyan-400"
        return "雪", "cloud-snow", "text-cyan-400"
    elif "소나기" in txt:
        return "にわか雨", "cloud-rain", "text-sky-400"
    elif "비" in txt:
        if "구름많고" in txt or "가끔" in txt or "한때" in txt:
            return "くもり一時雨", "cloud-rain", "text-sky-400"
        return "雨", "cloud-rain", "text-blue-500"
    elif "흐림" in txt:
        return "くもり", "cloud", "text-slate-400"
    elif "구름" in txt:
        return "晴れ時々くもり", "cloud-sun", "text-amber-400"
    elif "맑음" in txt or "맑" in txt:
        return "晴れ", "sun", "text-amber-500"
    elif "안개" in txt:
        return "霧", "cloud-fog", "text-slate-400"

    # コードフォールバック
    if cd in ["1", "2"]:
        return "晴れ", "sun", "text-amber-500"
    if cd in ["5", "6"]:
        return "晴れ時々くもり", "cloud-sun", "text-amber-400"
    if cd in ["7"]:
        return "くもり", "cloud", "text-slate-400"
    if cd in ["8", "9", "10", "11", "12"]:
        return "雨", "cloud-rain", "text-blue-500"

    return "晴れ時々くもり", "cloud-sun", "text-amber-400"

def fetch_busan_naver_weather_raw() -> Optional[Dict[str, Any]]:
    """NAVER天気から釜山（08110101 / 釜山港・中区）のHTMLを取得しブロックAPIデータを抽出"""
    url = "https://weather.naver.com/today/08110101"
    headers = {
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Accept-Language": "ja,ko;q=0.9,en;q=0.8"
    }

    try:
        req = urllib.request.Request(url, headers=headers)
        with urllib.request.urlopen(req, timeout=5) as res:
            if res.status == 200:
                html = res.read().decode("utf-8")
                idx = html.find("var blockApiResult = ")
                if idx == -1:
                    return None
                sub = html[idx + len("var blockApiResult = "):]
                end_idx = sub.find(";\n")
                if end_idx == -1:
                    end_idx = sub.find(";</script>")
                json_str = sub[:end_idx] if end_idx != -1 else sub
                data = json.loads(json_str)
                return data.get("results", {}).get("choiceResult", {})
    except Exception as e:
        print(f"NAVER Weather fetch failed for Busan: {e}")
    return None

def get_naver_busan_weather(force_refresh: bool = False) -> Dict[str, Any]:
    """釜山のNAVER天気予報（実況・週間10日間・1時間ごと予報）を取得・整形"""
    cache_key = "busan_naver"
    now_ts = time.time()

    # 30分キャッシュ
    if not force_refresh and cache_key in _NAVER_CACHE:
        entry = _NAVER_CACHE[cache_key]
        if (now_ts - entry.get("timestamp", 0)) < 1800:
            cached_data = dict(entry.get("data", {}))
            cached_data["cached"] = True
            return cached_data

    cr = fetch_busan_naver_weather_raw()
    if not cr:
        # キャッシュがあれば期限切れでも返却
        if cache_key in _NAVER_CACHE:
            cached_data = dict(_NAVER_CACHE[cache_key].get("data", {}))
            cached_data["cached"] = True
            return cached_data
        return {}

    now_info = cr.get("nowSynthesisFcast~~1", {}).get("nowFcast", {})
    weekly_list = cr.get("weeklyFcast~~1", {}).get("domesticWeeklyFcastList", [])
    hourly_list = cr.get("hourlyFcast~~1", {}).get("domesticHourlyFcastList", [])

    forecasts = []
    hourly_dict = {}

    # 1時間ごと(Hourly)予報のパース
    for h in hourly_list:
        ymd = h.get("aplYmd", "")
        tm = str(h.get("aplTm", ""))
        if len(ymd) == 8 and tm:
            formatted_date = f"{ymd[:4]}-{ymd[4:6]}-{ymd[6:8]}"
            hour_str = tm.zfill(2)
            time_key = f"{formatted_date}T{hour_str}:00"

            w_txt = h.get("wetrTxt", "")
            w_cd = h.get("wetrCd", "")
            jp_wetr, icon, color = parse_naver_weather_text(w_txt, w_cd)

            tmpr = h.get("tmpr")
            temp_str = f"{round(float(tmpr))}℃" if tmpr is not None else "--"
            pop = h.get("rainProb", "--")
            pop_str = f"{pop}%" if pop not in ["-", None, ""] else "--"
            wind_spd = h.get("windSpd", "")
            wind_str = f"{wind_spd}m/s" if wind_spd else ""

            hourly_dict[time_key] = {
                "weather": jp_wetr,
                "rawKorean": w_txt,
                "icon": icon,
                "color": color,
                "temp": temp_str,
                "pop": pop_str,
                "wind": wind_str
            }

    # 10日間(Weekly)予報のパース
    for w in weekly_list:
        ymd = w.get("aplYmd", "")
        if len(ymd) == 8:
            formatted_date = f"{ymd[:4]}-{ymd[4:6]}-{ymd[6:8]}"
            # 午後の天気を代表値とし、なければ午前
            pm_txt = w.get("pmWetrTxt") or w.get("amWetrTxt") or ""
            pm_cd = w.get("pmWetrCd") or w.get("amWetrCd") or ""
            jp_wetr, icon, color = parse_naver_weather_text(pm_txt, pm_cd)

            min_t = w.get("minTmpr")
            max_t = w.get("maxTmpr")
            min_str = f"{round(float(min_t))}℃" if min_t is not None else "--"
            max_str = f"{round(float(max_t))}℃" if max_t is not None else "--"

            am_pop = int(w.get("amRainProb") or 0)
            pm_pop = int(w.get("pmRainProb") or 0)
            max_pop = max(am_pop, pm_pop)
            pop_str = f"{max_pop}%"

            am_korean = w.get("amWetrTxt") or ""
            pm_korean = w.get("pmWetrTxt") or ""
            raw_w_str = f"NAVER天気: {pm_txt} (午前:{am_korean} / 午後:{pm_korean})"

            forecasts.append({
                "datetime": f"{formatted_date}T00:00:00+09:00",
                "date": formatted_date,
                "weatherCode": str(pm_cd),
                "weather": jp_wetr,
                "rawWeather": raw_w_str,
                "icon": icon,
                "color": color,
                "wind": "穏やか",
                "wave": "1.0m〜1.5m",
                "pop": pop_str,
                "tempMin": min_str,
                "tempMax": max_str,
                "reliability": "",
                "advice": "🇰🇷 釜山港観光（NAVER天気・韓国気象庁KMA連携）。チャガルチ市場や海雲台、釜山タワー散策をお楽しみください。"
            })

    rep_dt = now_info.get("fcastYmdt") or ""
    if len(rep_dt) >= 12:
        rep_display = f"{rep_dt[4:6]}/{rep_dt[6:8]} {rep_dt[8:10]}:{rep_dt[10:12]}"
    else:
        now_jst = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9)))
        rep_display = now_jst.strftime("%m/%d %H:%M")

    now_jst = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9)))
    fetched_at_str = now_jst.strftime("%Y/%m/%d %H:%M:%S")

    result = {
        "port": "釜山港 (Busan Port, Korea)",
        "portKey": "釜山",
        "lat": 35.1028,
        "lng": 129.0403,
        "matched": True,
        "isNaver": True,
        "source": "NAVER天気 (네이버 날씨 / 韓国気象庁KMA連携)",
        "publishingOffice": "NAVER Weather (Korea)",
        "reportDatetime": rep_dt,
        "reportDisplay": rep_display,
        "fetchedAt": fetched_at_str,
        "cached": False,
        "waveInfo": "波高 約 1.0m〜1.5m (釜山港・対馬海峡)",
        "overview": "NAVER天気・韓国気象庁公式データによる釜山港リアルタイム予報",
        "forecasts": forecasts,
        "hourly": hourly_dict
    }

    _NAVER_CACHE[cache_key] = {
        "timestamp": now_ts,
        "data": result
    }
    save_naver_cache()

    return result
