"""
テキスト行程パーサーモジュール
予約確認メールやクルーズ日程表の生テキスト（コピペ）から
日付、寄港地、入出港時刻、終日航海日を自動解析・抽出します。
"""

import re
from datetime import datetime, timedelta
from typing import Dict, Any, List, Optional
from jma_service import PORT_JMA_MAP

def normalize_time(time_str: str) -> str:
    """'午後3:00' -> '15:00', '午前10:00' -> '10:00' 等の時刻文字列を標準化"""
    if not time_str or time_str.strip() in ["--:--", "--", ""]:
        return "--:--"
    
    t = time_str.strip().replace("：", ":")
    is_pm = "午後" in t or "PM" in t.upper() or "夕方" in t or "夜" in t
    is_am = "午前" in t or "AM" in t.upper() or "朝" in t
    
    # 数字とコロンを抽出
    m = re.search(r"(\d{1,2})[:時](\d{2})?", t)
    if not m:
        return "--:--"
        
    hour = int(m.group(1))
    minute = int(m.group(2)) if m.group(2) else 0
    
    if is_pm and hour < 12:
        hour += 12
    elif is_am and hour == 12:
        hour = 0
        
    return f"{hour:02d}:{minute:02d}"

def normalize_date(date_str: str, default_year: int = 2027) -> tuple:
    """'26/09/15', '2026/09/15', '9/15', '2026年9月15日' を (YYYY-MM-DD, YYYY/MM/DD, 曜日) に変換"""
    s = date_str.strip()
    m = re.search(r"(\d{2,4})[/\-年](\d{1,2})[/\-月](\d{1,2})日?", s)
    if not m:
        # '9/15' パターン
        m_short = re.search(r"(\d{1,2})[/\-月](\d{1,2})日?", s)
        if m_short:
            month = int(m_short.group(1))
            day = int(m_short.group(2))
            year = default_year
        else:
            return ("", "", "")
    else:
        y_val = int(m.group(1))
        year = (2000 + y_val) if y_val < 100 else y_val
        month = int(m.group(2))
        day = int(m.group(3))

    try:
        dt = datetime(year, month, day)
        weekdays_jp = ["月", "火", "水", "木", "金", "土", "日"]
        return (dt.strftime("%Y-%m-%d"), dt.strftime("%Y/%m/%d"), weekdays_jp[dt.weekday()])
    except Exception:
        return ("", "", "")

def detect_port_name(text: str) -> tuple:
    """テキストから寄港地名を抽出"""
    # 終日航海判定
    if any(k in text for k in ["クルージング", "航海", "洋上", "Sea Day", "At Sea"]):
        return ("終日航海 (Sea Day)", "sea")
        
    # マッピング済みの主要港を検索
    for port_key in PORT_JMA_MAP.keys():
        if port_key in text:
            return (port_key, "port")
            
    # 特殊表記の処理
    if "富士山" in text or "清水" in text:
        return ("清水", "port")
        
    # 一般的な地名の抽出（カッコ除去等）
    clean_text = re.sub(r"[0-9/:apmAPM午前午後出入港（）\(\)\s、,]", "", text)
    if clean_text:
        return (clean_text[:10], "port")
        
    return ("寄港地", "port")

def parse_pasted_itinerary(raw_text: str, ship_hint: str = "") -> Dict[str, Any]:
    """
    ユーザーが貼り付けた生テキストから行程を解析
    """
    # 改行を跨ぐ "出\n\n港" や "入\n\n港" を正規化
    clean_text = re.sub(r"出\s*\n+\s*港", "出港", raw_text)
    clean_text = re.sub(r"入\s*\n+\s*港", "入港", clean_text)
    
    # 船名の自動検出
    ship_name = ship_hint or "MSCベリッシマ (MSC Bellissima)"
    if "ベリッシマ" in raw_text or "MSC" in raw_text:
        ship_name = "MSCベリッシマ (MSC Bellissima)"
    elif "プリンセス" in raw_text:
        ship_name = "ダイヤモンド・プリンセス (Diamond Princess)"
    elif "飛鳥" in raw_text:
        ship_name = "飛鳥II (Asuka II)"
    elif "にっぽん丸" in raw_text:
        ship_name = "にっぽん丸 (Nippon Maru)"

    lines = clean_text.split("\n")
    parsed_days = []
    
    date_regex = r"(\d{2,4}[/\-年]\d{1,2}[/\-月]\d{1,2}|\d{1,2}[/\-月]\d{1,2}日?)"
    
    for line in lines:
        line_str = line.strip()
        if not line_str:
            continue
            
        # 行内に日付が含まれるか
        date_match = re.search(date_regex, line_str)
        if not date_match:
            continue
            
        # 入港/出港/クルージングまたは港名が含まれる行を抽出
        if not any(k in line_str for k in ["出港", "入港", "クルージング", "航海", "横浜", "東京", "神戸", "長崎", "釜山", "高知", "清水", "那覇", "石垣", "宮古島", "平良", "函館", "小樽", "金沢", "鹿児島", "基隆", "台湾", "済州"]):
            continue
            
        date_part = date_match.group(1)
        iso_date, date_fmt, weekday = normalize_date(date_part)
        if not iso_date:
            continue

        # 寄港地
        port_name, port_type = detect_port_name(line_str)
        
        # 入港時刻
        arrive_time = "--:--"
        arrive_match = re.search(r"((?:午前|午後)?[0-9]{1,2}[:時][0-9]{2}?)\s*入港", line_str)
        if arrive_match:
            arrive_time = normalize_time(arrive_match.group(1))

        # 出港時刻
        depart_time = "--:--"
        depart_match = re.search(r"((?:午前|午後)?[0-9]{1,2}[:時][0-9]{2}?)\s*出港", line_str)
        if depart_match:
            depart_time = normalize_time(depart_match.group(1))
            
        # 最初と最後の日のタイプ補正
        highlight = f"{port_name}でのクルーズ日程。"
        if port_type == "sea":
            highlight = "洋上での快適なクルージング。船内イベント・ショー・プールや展望大浴場を満喫！"
        elif arrive_time == "--:--" and depart_time != "--:--":
            port_type = "departure"
            highlight = f"{port_name}より感動のセイルアウェイ出港！"
        elif arrive_time != "--:--" and depart_time == "--:--":
            port_type = "arrival"
            highlight = f"{port_name}に帰港。船内での思い出を胸に下船。"

        parsed_days.append({
            "dayNumber": len(parsed_days) + 1,
            "date": date_fmt,
            "isoDate": iso_date,
            "weekday": weekday,
            "port": port_name,
            "arrive": arrive_time,
            "depart": depart_time,
            "type": port_type,
            "highlight": highlight,
            "dress": "フォーマル" if port_type == "sea" else "スマートカジュアル",
            "rawLine": line_str
        })

    # 重複日の統合（同日に出港と入港が別行にある場合など）
    merged_days = []
    seen_dates = {}
    for d in parsed_days:
        iso = d["isoDate"]
        if iso in seen_dates:
            existing = seen_dates[iso]
            if d["arrive"] != "--:--": existing["arrive"] = d["arrive"]
            if d["depart"] != "--:--": existing["depart"] = d["depart"]
            if d["port"] != "寄港地" and existing["port"] == "寄港地":
                existing["port"] = d["port"]
        else:
            seen_dates[iso] = d
            merged_days.append(d)

    # 日番号の再採番
    for i, d in enumerate(merged_days):
        d["dayNumber"] = i + 1
        if i == 0 and d["type"] != "sea":
            d["type"] = "departure"
        elif i == len(merged_days) - 1 and d["type"] != "sea":
            d["type"] = "arrival"

    total_days = len(merged_days)
    nights = max(1, total_days - 1)
    dep_date = merged_days[0]["isoDate"] if merged_days else datetime.now().strftime("%Y-%m-%d")

    # 寄港地名の一覧からタイトル生成
    ports_list = [d["port"] for d in merged_days if d["type"] != "sea"]
    title_ports = "・".join(ports_list[:4]) if ports_list else "日本周遊"
    title = f"{ports_list[0] if ports_list else '那覇'}発着 {title_ports} クルーズ {nights}泊{total_days}日"

    is_msc = "ベリッシマ" in ship_name or "MSC" in ship_name
    is_princess = "プリンセス" in ship_name
    return {
        "found": True,
        "isCustomPasted": True,
        "cruiseCode": f"CUSTOM-{datetime.now().strftime('%Y%m%d')}",
        "source": "ユーザー入力・予約確認テキスト取込",
        "sourceUrl": "",
        "ship": {
            "name": ship_name,
            "company": "MSCクルーズ" if is_msc else ("プリンセス・クルーズ" if is_princess else "クルーズライン"),
            "tonnage": "171,598トン" if is_msc else "115,875トン",
            "capacity": "5,655名" if is_msc else "2,706名",
            "features": "ご登録いただいた確定旅程です。JMA気象庁天気・台湾CWA・海況・マップ・持ち物リストとリアルタイム連携しています。"
        },
        "departureDate": dep_date,
        "title": title,
        "nights": nights,
        "totalDays": total_days,
        "schedule": merged_days
    }
