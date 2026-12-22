"""
CWA Taiwan Weather Service Module (Keelung Port Dedicated Integration)
Fetches and parses real-time & weekly weather forecasts from Central Weather Administration (交通部中央氣象署)
combined with Open-Meteo Forecast & Marine APIs for hourly and extended 16-day coverage.
"""

import os
import re
import time
import datetime
import json
import urllib.request
import urllib.error
from typing import Dict, Any, Optional, Tuple

DATA_DIR = os.environ.get("DATA_DIR") or os.path.dirname(os.path.abspath(__file__))

os.makedirs(DATA_DIR, exist_ok=True)
CWA_CACHE_FILE = os.path.join(DATA_DIR, "cwa_weather_cache.json")
_CWA_CACHE: Dict[str, Any] = {}


def load_cwa_cache():
    global _CWA_CACHE
    if os.path.exists(CWA_CACHE_FILE):
        try:
            with open(CWA_CACHE_FILE, "r", encoding="utf-8") as f:
                _CWA_CACHE = json.load(f)
        except Exception as e:
            print(f"Failed to load CWA weather cache: {e}")
            _CWA_CACHE = {}


def save_cwa_cache():
    try:
        with open(CWA_CACHE_FILE, "w", encoding="utf-8") as f:
            json.dump(_CWA_CACHE, f, ensure_ascii=False, indent=2)
    except Exception as e:
        print(f"Failed to save CWA weather cache: {e}")


load_cwa_cache()


def parse_cwa_weather_text(txt: str) -> Tuple[str, str, str]:
    """台湾繁体字の天気テキストを日本語天気名・SVGアイコン名・カラークラスに変換"""
    t = str(txt or "").strip()
    if "雷" in t:
        return ("雷雨", "cloud-lightning", "text-blue-600")
    if "雨" in t:
        if "晴" in t:
            return ("晴れ一時雨", "cloud-sun-rain", "text-sky-400")
        if "短暫" in t or "多雲" in t:
            return ("くもり一時雨", "cloud-rain", "text-sky-400")
        return ("雨", "cloud-rain", "text-blue-500")
    if "晴" in t and ("多雲" in t or "陰" in t):
        return ("晴れ時々くもり", "cloud-sun", "text-amber-400")
    if "晴" in t:
        return ("晴れ", "sun", "text-amber-500")
    if "陰" in t or "多雲" in t:
        return ("くもり", "cloud", "text-slate-400")
    return ("晴れ時々くもり", "cloud-sun", "text-amber-400")


def _resolve_cwa_date(mm_dd: str, today_date: datetime.date) -> str:
    """MM/DD文字列から年またぎを考慮した YYYY-MM-DD を算出"""
    m = re.match(r"^\s*(\d{1,2})/(\d{1,2})\s*$", mm_dd)
    if not m:
        return ""
    month = int(m.group(1))
    day = int(m.group(2))
    year = today_date.year
    # 12月に翌年1月の予報が表示された場合は year + 1
    if today_date.month >= 11 and month <= 2:
        year += 1
    elif today_date.month <= 2 and month >= 11:
        year -= 1
    try:
        return datetime.date(year, month, day).strftime("%Y-%m-%d")
    except ValueError:
        return ""


def fetch_cwa_weekly_keelung() -> Dict[str, Any]:
    """台湾中央気象署 (CWA) 基隆市(10017)週間予報HTMLを取得・解析"""
    url = "https://www.cwa.gov.tw/V8/C/W/County/MOD/Week/10017_Week_m.html"
    headers = {
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Referer": "https://www.cwa.gov.tw/V8/C/W/County/County.html?CID=10017",
        "Accept-Language": "zh-TW,ja;q=0.9,en;q=0.8",
    }
    daily_map: Dict[str, Dict[str, Any]] = {}
    issue_time = ""

    try:
        req = urllib.request.Request(url, headers=headers)
        with urllib.request.urlopen(req, timeout=6) as res:
            if res.status != 200:
                return {"issueTime": "", "days": {}}
            html = res.read().decode("utf-8", errors="replace")

        issue_m = re.search(r'id="Week_IssueTime"[^>]*>發布時間：([^<]+)<', html)
        if issue_m:
            issue_time = issue_m.group(1).strip()

        now_jst = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).date()

        # 各日パネルを抽出
        panels = re.findall(
            r'<div class="panel panel-default">([\s\S]*?)(?=<div class="panel panel-default">|\Z)',
            html,
        )
        for panel in panels:
            date_m = re.search(
                r'<span class="date">[\s\S]*?<span>(\d{1,2}/\d{1,2})</span>', panel
            )
            if not date_m:
                continue
            date_key = _resolve_cwa_date(date_m.group(1), now_jst)
            if not date_key:
                continue

            day_block = re.search(r'<span class="Day">([\s\S]*?)</span>\s*<span class="Night">', panel)
            night_block = re.search(r'<span class="Night">([\s\S]*?)</a>', panel)

            day_alt = ""
            night_alt = ""
            temps = []

            if day_block:
                alt_m = re.search(r'alt="([^"]+)"', day_block.group(1))
                if alt_m:
                    day_alt = alt_m.group(1).strip()
                t_m = re.search(r'class="tem-C[^"]*"[^>]*>(-?\d+)\s*-\s*(-?\d+)<', day_block.group(1))
                if t_m:
                    temps.extend([int(t_m.group(1)), int(t_m.group(2))])

            if night_block:
                alt_m = re.search(r'alt="([^"]+)"', night_block.group(1))
                if alt_m:
                    night_alt = alt_m.group(1).strip()
                t_m = re.search(r'class="tem-C[^"]*"[^>]*>(-?\d+)\s*-\s*(-?\d+)<', night_block.group(1))
                if t_m:
                    temps.extend([int(t_m.group(1)), int(t_m.group(2))])

            rep_txt = day_alt or night_alt
            jp_weather, icon, color = parse_cwa_weather_text(rep_txt)

            daily_map[date_key] = {
                "weather": jp_weather,
                "icon": icon,
                "color": color,
                "dayRaw": day_alt,
                "nightRaw": night_alt,
                "tempMin": f"{min(temps)}℃" if temps else None,
                "tempMax": f"{max(temps)}℃" if temps else None,
            }
    except Exception as e:
        print(f"CWA weekly fetch failed for Keelung: {e}")

    return {"issueTime": issue_time, "days": daily_map}


def _extract_wave_from_cwa_text(text: str) -> str:
    """CWAの風浪表現（例: 浪高2至3公尺 / 浪高3轉4再轉5公尺）を日本語波高表記に整形"""
    m_range = re.search(r"浪高\s*(\d+(?:\.\d+)?)\s*至\s*(\d+(?:\.\d+)?)\s*公尺", text)
    if m_range:
        return f"{float(m_range.group(1)):.1f}〜{float(m_range.group(2)):.1f}m"
    m_turn = re.search(r"浪高\s*(\d+(?:\.\d+)?)\s*轉\s*(\d+(?:\.\d+)?)", text)
    if m_turn:
        return f"{float(m_turn.group(1)):.1f}〜{float(m_turn.group(2)):.1f}m"
    m_single = re.search(r"浪高\s*(\d+(?:\.\d+)?)\s*公尺", text)
    if m_single:
        return f"約 {float(m_single.group(1)):.1f}m"
    return ""


def fetch_cwa_coastal_keelung() -> Dict[str, Any]:
    """台湾中央気象署 (CWA) W50_Data.js から基隆(10017)の直近波高・降水確率を抽出"""
    url = "https://www.cwa.gov.tw/Data/js/fcst/W50_Data.js"
    headers = {
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
        "Referer": "https://www.cwa.gov.tw/V8/C/W/County/County.html?CID=10017",
    }
    res_data: Dict[str, Any] = {"waveInfo": "", "pop": "", "title": "", "dataTime": ""}

    try:
        req = urllib.request.Request(url, headers=headers)
        with urllib.request.urlopen(req, timeout=6) as res:
            if res.status != 200:
                return res_data
            txt = res.read().decode("utf-8", errors="replace")

        m = re.search(r"'10017'\s*:\s*\{([\s\S]*?)\}", txt)
        if not m:
            return res_data
        block = m.group(1)

        title_m = re.search(r"'Title'\s*:\s*'([^']+)'", block)
        if title_m:
            res_data["title"] = title_m.group(1).strip()

        dt_m = re.search(r"'DataTime'\s*:\s*'([^']+)'", block)
        if dt_m:
            res_data["dataTime"] = dt_m.group(1).strip()

        pop_m = re.search(r"降雨機率(\d+)%", block)
        if pop_m:
            res_data["pop"] = f"{pop_m.group(1)}%"

        wave_str = _extract_wave_from_cwa_text(block)
        if wave_str:
            res_data["waveInfo"] = f"{wave_str} (基隆沿岸・東シナ海南部)"
            res_data["waveShort"] = wave_str
    except Exception as e:
        print(f"CWA W50 fetch failed for Keelung: {e}")

    return res_data


def _fetch_keelung_marine_waves() -> Dict[str, str]:
    """Open-Meteo Marine API から基隆沖の日別最大波高(8日間)を取得"""
    url = (
        "https://marine-api.open-meteo.com/v1/marine"
        "?latitude=25.16&longitude=121.76"
        "&daily=wave_height_max"
        "&timezone=Asia%2FTokyo&forecast_days=8"
    )
    wave_by_date: Dict[str, str] = {}
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "CruiseNavi-App/2.0"})
        with urllib.request.urlopen(req, timeout=5) as res:
            if res.status == 200:
                data = json.loads(res.read().decode("utf-8"))
                daily = data.get("daily", {})
                times = daily.get("time", [])
                heights = daily.get("wave_height_max", [])
                for t, h in zip(times, heights):
                    if h is not None:
                        wave_by_date[t] = f"約 {float(h):.1f}m"
    except Exception as e:
        print(f"Open-Meteo Marine fetch failed for Keelung: {e}")
    return wave_by_date


def get_cwa_keelung_weather(force_refresh: bool = False) -> Dict[str, Any]:
    """
    基隆港の気象データを取得・統合（30分キャッシュ付き）
    台湾中央気象署 (CWA) 週間予報・沿岸風浪 + Open-Meteo (16日予報・時間別) + Marine波高
    """
    cache_key = "keelung_cwa"
    now_ts = time.time()

    if not force_refresh and cache_key in _CWA_CACHE:
        entry = _CWA_CACHE[cache_key]
        if (now_ts - entry.get("timestamp", 0)) < 1800:
            cached_data = dict(entry.get("data", {}))
            cached_data["cached"] = True
            return cached_data

    # 循環インポート回避のため関数内でインポート
    try:
        from jma_service import fetch_open_meteo_weather, get_cruise_weather_advice
    except ImportError:
        from backend.jma_service import fetch_open_meteo_weather, get_cruise_weather_advice

    lat, lng = 25.1333, 121.7333
    om_data = fetch_open_meteo_weather(lat, lng, "基隆")
    cwa_weekly = fetch_cwa_weekly_keelung()
    cwa_coastal = fetch_cwa_coastal_keelung()
    marine_waves = _fetch_keelung_marine_waves()

    cwa_days = cwa_weekly.get("days", {})
    now_jst = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9)))
    today_str = now_jst.strftime("%Y-%m-%d")
    fetched_at_str = now_jst.strftime("%Y/%m/%d %H:%M:%S")
    rep_display = cwa_weekly.get("issueTime") or cwa_coastal.get("dataTime") or now_jst.strftime("%m/%d %H:%M")

    # 基準波高の決定
    base_wave = cwa_coastal.get("waveInfo") or ""
    if not base_wave and today_str in marine_waves:
        base_wave = f"{marine_waves[today_str]} (基隆港・台湾北部沖)"
    if not base_wave:
        base_wave = "約 1.5〜2.5m (台湾北部・冬期季節風注意)"

    merged_forecasts = []
    om_forecasts = om_data.get("forecasts", [])
    seen_dates = set()

    for idx, fc in enumerate(om_forecasts):
        d_key = fc.get("date", "")
        seen_dates.add(d_key)
        item = dict(fc)

        day_wave = marine_waves.get(d_key) or cwa_coastal.get("waveShort") or item.get("wave") or "1.5m"
        if idx == 0 and cwa_coastal.get("waveShort"):
            day_wave = cwa_coastal["waveShort"]

        if d_key in cwa_days:
            cwa_info = cwa_days[d_key]
            item["weather"] = cwa_info["weather"]
            item["icon"] = cwa_info["icon"]
            item["color"] = cwa_info["color"]
            if cwa_info.get("tempMin"):
                item["tempMin"] = cwa_info["tempMin"]
            if cwa_info.get("tempMax"):
                item["tempMax"] = cwa_info["tempMax"]
            if idx == 0 and cwa_coastal.get("pop"):
                item["pop"] = cwa_coastal["pop"]
            item["rawWeather"] = (
                f"台湾中央気象署 (CWA): {cwa_info['weather']} "
                f"(日中:{cwa_info.get('dayRaw') or '-'} / 夜間:{cwa_info.get('nightRaw') or '-'})"
            )
        else:
            item["rawWeather"] = f"Open-Meteo Marine: {item.get('weather', '')}"

        item["wave"] = day_wave
        item["advice"] = (
            "🇹🇼 基隆港寄港（台湾中央気象署CWA・Open-Meteo連携）。"
            "冬の基隆は雨や風が出やすいため折りたたみ傘・防風上着を携行し、時差（日本より-1時間）にご注意ください。 "
            + get_cruise_weather_advice(item["weather"], day_wave, item.get("wind", ""))
        )
        merged_forecasts.append(item)

    # Open-Meteoにない日付がCWA側にあれば補完
    for d_key, cwa_info in sorted(cwa_days.items()):
        if d_key not in seen_dates:
            day_wave = marine_waves.get(d_key) or cwa_coastal.get("waveShort") or "1.5m"
            merged_forecasts.append({
                "datetime": f"{d_key}T00:00:00+09:00",
                "date": d_key,
                "weatherCode": "100",
                "weather": cwa_info["weather"],
                "rawWeather": f"台湾中央気象署 (CWA): {cwa_info['weather']}",
                "icon": cwa_info["icon"],
                "color": cwa_info["color"],
                "wind": "",
                "wave": day_wave,
                "pop": "--",
                "tempMin": cwa_info.get("tempMin") or "--",
                "tempMax": cwa_info.get("tempMax") or "--",
                "reliability": "",
                "advice": get_cruise_weather_advice(cwa_info["weather"], day_wave, ""),
            })

    result = {
        "port": "基隆港 (Keelung, Taiwan)",
        "portKey": "基隆",
        "lat": lat,
        "lng": lng,
        "matched": True,
        "isCwa": True,
        "source": "台湾中央気象署 (CWA) / Open-Meteo Marine連携",
        "publishingOffice": "交通部中央氣象署 (CWA Taiwan)",
        "reportDatetime": now_jst.strftime("%Y-%m-%dT%H:%M:%S+09:00"),
        "reportDisplay": rep_display,
        "fetchedAt": fetched_at_str,
        "cached": False,
        "waveInfo": base_wave,
        "overview": cwa_coastal.get("title") or "台湾中央気象署 (CWA) 基隆市公式予報・波浪連携",
        "forecasts": merged_forecasts,
        "hourly": om_data.get("hourly", {}),
    }

    _CWA_CACHE[cache_key] = {
        "timestamp": now_ts,
        "data": result,
    }
    save_cwa_cache()
    return result
