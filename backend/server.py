"""
CruiseNavi Backend Server
Python standard library based HTTP REST & Static File Server.
Zero external pip dependencies required.
"""

import os
import re
import sys
import json
import time
import datetime
import urllib.parse
from http.server import HTTPServer, SimpleHTTPRequestHandler
from typing import Dict, Any, List

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BACKEND_DIR = os.path.dirname(os.path.abspath(__file__))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from jma_service import get_weather_for_port, PORT_JMA_MAP
from yahoo_service import get_yahoo_weather_for_port
from cruise_data import (
    CRUISE_SHIPS,
    PORT_GUIDE_DB,
    get_ship_info,
    get_available_official_cruises,
    find_official_itinerary
)
from itinerary_parser import parse_pasted_itinerary

PORT = 8080
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FRONTEND_DIR = os.path.join(BASE_DIR, "frontend")

DATA_DIR = os.environ.get("DATA_DIR") or os.path.dirname(os.path.abspath(__file__))

os.makedirs(DATA_DIR, exist_ok=True)
LOG_FILE = os.path.join(DATA_DIR, "access.log")

# 直近のアクセスログをメモリ上にも保持（最大200件）
RECENT_LOGS: List[Dict[str, Any]] = []

def is_bot_or_healthcheck(path: str, user_agent: str) -> bool:
    if path in ["/api/health", "/health", "/healthz"]:
        return True
    ua = (user_agent or "").lower()
    bot_keywords = [
        "python-urllib", "python-requests", "curl/", "wget/", "httpie",
        "bot", "spider", "crawler", "healthcheck", "docker", "uptime", "probe", "monitoring"
    ]
    for kw in bot_keywords:
        if kw in ua:
            return True
    return False

def parse_device(user_agent: str, path: str = "") -> str:
    if path in ["/api/health", "/health", "/healthz"]:
        return "🩺 HealthCheck"
    ua = (user_agent or "").lower()
    if "iphone" in ua:
        return "📱 iPhone"
    elif "ipad" in ua:
        return "📱 iPad"
    elif "android" in ua:
        return "📱 Android"
    elif "macintosh" in ua or "mac os" in ua:
        return "💻 Mac"
    elif "windows" in ua:
        return "💻 Windows"
    elif "linux" in ua:
        return "🐧 Linux"
    elif any(kw in ua for kw in ["curl", "python", "bot", "spider", "crawler", "probe"]):
        return "🤖 Bot/Tool"
    return "🌐 Other"

def log_access(client_ip: str, method: str, path: str, status_code: int, user_agent: str, host: str, duration_ms: float = 0.0):
    # ヘルスチェック (/api/health) および ログ画面自体のアクセス (/logs, /api/logs) はログ記録をスキップ
    clean_path = path.split("?")[0]
    if clean_path in ["/api/health", "/health", "/healthz", "/logs", "/api/logs"] or "python-urllib" in (user_agent or "").lower():
        return

    # 日本時間 (JST) でのタイムスタンプ
    now_jst = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9)))
    time_str = now_jst.strftime("%Y-%m-%d %H:%M:%S JST")
    device = parse_device(user_agent, path=path)
    is_bot = is_bot_or_healthcheck(path, user_agent)
    
    log_entry = {
        "timestamp": time_str,
        "ip": client_ip,
        "method": method,
        "path": path,
        "status": status_code,
        "device": device,
        "host": host,
        "userAgent": user_agent,
        "isBot": is_bot,
        "durationMs": round(duration_ms, 2)
    }
    
    RECENT_LOGS.append(log_entry)
    if len(RECENT_LOGS) > 300:
        RECENT_LOGS.pop(0)

    # コンソール (stdout) にカラー付きで分かりやすく出力
    color = "\033[92m" if status_code < 400 else "\033[91m"
    reset = "\033[0m"
    log_line = f"[{time_str}] {device:<12} | IP: {client_ip:<15} | {color}{method} {path} ({status_code}){reset} | Host: {host}"
    print(log_line, flush=True)

    # ログファイル (access.log) に書き込み
    try:
        with open(LOG_FILE, "a", encoding="utf-8") as f:
            f.write(f"[{time_str}] [{device}] IP={client_ip} Host={host} {method} {path} {status_code} UA={user_agent}\n")
    except Exception as e:
        print(f"Failed to write to access.log: {e}", flush=True)

# MSCベリッシマ（2027/1/3 那覇発着 沖縄・石垣・台湾(基隆)・宮古島 4泊5日）専用持ち物リスト
DEFAULT_PACKING_ITEMS = [
    {"category": "必須書類・台湾入国・貴重品", "items": [
        {"id": "doc1", "name": "パスポート原本 (残存有効期間 帰国時185日/6ヶ月以上必須)", "required": True, "checked": False},
        {"id": "doc8", "name": "パスポート顔写真ページのコピー 2〜3枚 (各寄港地下船時の本人確認用・超重要！)", "required": True, "checked": False},
        {"id": "doc9", "name": "台湾オンライン入国カード (TWAC) 登録完了画面・スクショ (到着7日前 12/30〜申請必須・紙廃止)", "required": True, "checked": False},
        {"id": "doc2", "name": "MSCクルーズ乗船券 (E-ticket) ＆ 荷物タグ印刷物", "required": True, "checked": False},
        {"id": "doc10", "name": "スマホアプリ「MSC for Me」事前ダウンロード (船内スケジュール・マップ確認用)", "required": True, "checked": False},
        {"id": "doc3", "name": "海外旅行保険証券 (クレカ付帯条件または個別加入証書)", "required": True, "checked": False},
        {"id": "doc4", "name": "クレジットカード (船内決済登録用: VISA / Mastercard / JCB / Amex)", "required": True, "checked": False},
        {"id": "doc5", "name": "台湾ドル現金 (夜市・路線バス用小額紙幣) ＆ 日本円現金", "required": True, "checked": False},
        {"id": "doc7", "name": "スキミング防止 パスポートケース・貴重品ポーチ", "required": False, "checked": False, "amazon_query": "パスポートケース スキミング防止 首下げ"},
    ]},
    {"category": "MSCベリッシマ ドレスコード・冬期沖縄防風ウェア", "items": [
        {"id": "dr4", "name": "エレガントナイト用ジャケット / 襟付きシャツ / きれいめワンピース (1回予定)", "required": True, "checked": False, "amazon_query": "テーラードジャケット メンズ 旅行"},
        {"id": "dr1", "name": "フォーマル用ネクタイ / スーツ / ドレス小物 (任意・華やかに楽しみたい方向け)", "required": False, "checked": False, "amazon_query": "クルーズ フォーマル ドレス ワンピース"},
        {"id": "dr5", "name": "ホワイトナイト用 白い服・白い小物 (MSC名物デッキパーティー用)", "required": False, "checked": False, "amazon_query": "ホワイト ワンピース リゾート"},
        {"id": "dr6", "name": "イタリアンナイト用 緑・白・赤のアクセント小物 (ストール・シャツ等)", "required": False, "checked": False, "amazon_query": "イタリアンカラー スカーフ ストール"},
        {"id": "dr7", "name": "防風ウインドブレーカー / ライトダウン (1月の沖縄・先島は北東季節風対策必須)", "required": True, "checked": False, "amazon_query": "ライトダウン 防風 ウインドブレーカー"},
        {"id": "dr8", "name": "長袖シャツ・カーディガン (日中20℃前後の気温差・船内冷房調整用)", "required": True, "checked": False, "amazon_query": "カーディガン UVカット 冷房対策"},
    ]},
    {"category": "船内生活＆客室用 (MSCベリッシマ必需品)", "items": [
        {"id": "cb1", "name": "防水ネックストラップ (クルーズカード携帯用・乗下船＆船内決済で常時必須！)", "required": True, "checked": False, "amazon_query": "クルーズ ネックストラップ 防水 パスケース"},
        {"id": "cb4", "name": "室内用スリッパ / ルームシューズ (MSC客室には備え付けなし)", "required": True, "checked": False, "amazon_query": "折りたたみ スリッパ 旅行用 洗える"},
        {"id": "cb10", "name": "歯ブラシ・歯磨き粉・ヘアブラシ (海外船のため客室アメニティなし)", "required": True, "checked": False, "amazon_query": "トラベル 歯ブラシセット 旅行用"},
        {"id": "cb7", "name": "非サージ式 電源タップ (※サージ保護付は保安検査で没収されます)", "required": True, "checked": False, "amazon_query": "電源タップ サージなし 海外旅行"},
        {"id": "cb5", "name": "超強力マグネットフック (客室の鉄製壁に上着やバッグ・帽子を吊るす定番品)", "required": True, "checked": False, "amazon_query": "超強力 マグネットフック 旅行 クルーズ"},
        {"id": "cb6", "name": "マルチ変換プラグ (MSC客室はUS/EUプラグ混在) ＆ 急速USB充電器", "required": True, "checked": False, "amazon_query": "海外変換プラグ マルチ USB充電器"},
        {"id": "cb8", "name": "衣類圧縮バッグ / トラベルパッキングポーチ", "required": False, "checked": False, "amazon_query": "トラベル 圧縮バッグ ファスナー"},
        {"id": "cb3", "name": "水着 / ラッシュガード (屋内の開閉式温水プール・ジャグジー用)", "required": False, "checked": False, "amazon_query": "ラッシュガード メンズ レディース"},
    ]},
    {"category": "寄港地観光＆衛生・常備薬", "items": [
        {"id": "med1", "name": "酔い止め薬 (アネロン ニスキャップ等・1月の東シナ海うねり対策に必須！)", "required": True, "checked": False, "amazon_query": "アネロン 酔い止め"},
        {"id": "med7", "name": "酔い止めバンド (シーバンド・眠気対策や予備として)", "required": False, "checked": False, "amazon_query": "シーバンド 酔い止め リストバンド"},
        {"id": "med4", "name": "折りたたみ傘 / 軽量レインコート (冬の基隆は雨天率が高いため必須！)", "required": True, "checked": False, "amazon_query": "折りたたみ傘 超軽量 晴雨兼用 遮光"},
        {"id": "med2", "name": "常備薬 (胃腸薬・解熱鎮痛薬・絆創膏・のど飴・マスク)", "required": True, "checked": False, "amazon_query": "トラベル ピルケース お薬ポーチ"},
        {"id": "med3", "name": "寄港地用軽量折りたたみリュック / モバイルバッテリー", "required": True, "checked": False, "amazon_query": "折りたたみリュック 軽量 防水"},
        {"id": "med5", "name": "日焼け止め / サングラス (南西諸島の晴天時・洋上デッキ用)", "required": False, "checked": False, "amazon_query": "日焼け止め ウォータープルーフ"},
        {"id": "med6", "name": "歩きやすいスニーカー (九份の石段・国際通り・離島散策用)", "required": True, "checked": False, "amazon_query": "ウォーキングシューズ 歩きやすい 旅行"},
    ]}
]

class CruiseRequestHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=FRONTEND_DIR, **kwargs)

    def log_message(self, format, *args):
        # Python標準の標準エラー出力を抑制（log_accessで一元管理するため）
        pass

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache, no-store, must-revalidate")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")
        super().end_headers()

    def _get_client_ip(self) -> str:
        # プロキシ・トンネルヘッダーを優先して本物のクライアントIPを取得
        xff = self.headers.get("X-Forwarded-For")
        if xff:
            return xff.split(",")[0].strip()
        cf_ip = self.headers.get("CF-Connecting-IP")
        if cf_ip:
            return cf_ip.strip()
        tailscale_user = self.headers.get("Tailscale-User-Login")
        if tailscale_user:
            return f"TS:{tailscale_user}"
        return self.client_address[0] if self.client_address else "unknown"

    def _log_request(self, status_code: int, start_time: float, custom_path: str = None):
        client_ip = self._get_client_ip()
        user_agent = self.headers.get("User-Agent", "-")
        host = self.headers.get("Host", "-")
        duration_ms = (time.time() - start_time) * 1000
        log_access(
            client_ip=client_ip,
            method=self.command,
            path=custom_path or self.path,
            status_code=status_code,
            user_agent=user_agent,
            host=host,
            duration_ms=duration_ms
        )

    def _send_json_response(self, data: Any, status_code: int = 200, start_time: float = None, custom_path: str = None):
        body = json.dumps(data, ensure_ascii=False, indent=2).encode("utf-8")
        self.send_response(status_code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()
        self.wfile.write(body)
        if start_time is not None:
            self._log_request(status_code, start_time, custom_path=custom_path)

    def _render_logs_html(self, show_all: bool = False) -> bytes:
        # デフォルトではBot/ヘルスチェックを除外したユーザーアクセスのみ
        all_logs = list(reversed(RECENT_LOGS))
        user_logs = [item for item in all_logs if not item.get("isBot", False)]
        display_logs = all_logs if show_all else user_logs
        
        # 統計集計（ユーザーアクセス基準）
        iphone_count = sum(1 for item in user_logs if "iPhone" in item.get("device", ""))
        ipad_count = sum(1 for item in user_logs if "iPad" in item.get("device", ""))
        mac_count = sum(1 for item in user_logs if "Mac" in item.get("device", ""))
        win_count = sum(1 for item in user_logs if "Windows" in item.get("device", ""))
        android_count = sum(1 for item in user_logs if "Android" in item.get("device", ""))
        other_count = len(user_logs) - (iphone_count + ipad_count + mac_count + win_count + android_count)
        
        rows_html = ""
        for item in display_logs:
            status_badge = f'<span class="badge status-ok">{item["status"]}</span>' if item["status"] < 400 else f'<span class="badge status-err">{item["status"]}</span>'
            bot_tag = '<span class="badge bot-tag">Bot</span>' if item.get("isBot") else ''
            
            # ハイライト（iPhone / iPad）
            row_class = ""
            if "iPhone" in item['device']:
                row_class = 'class="row-iphone"'
            elif "iPad" in item['device']:
                row_class = 'class="row-ipad"'
            elif item.get("isBot"):
                row_class = 'class="row-bot"'
                
            rows_html += f"""
            <tr {row_class}>
                <td class="ts">{item['timestamp']}</td>
                <td><strong>{item['device']}</strong> {bot_tag}</td>
                <td><code>{item['ip']}</code></td>
                <td><span class="badge method">{item['method']}</span></td>
                <td><code class="path">{item['path']}</code></td>
                <td>{status_badge}</td>
                <td><small class="host">{item['host']}</small></td>
                <td class="ua" title="{item['userAgent']}">{item['userAgent']}</td>
            </tr>
            """

        html = f"""<!DOCTYPE html>
<html lang="ja">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>☀️ クルーズ日和 アクセスログモニター</title>
    <style>
        :root {{
            --bg: #0b1329;
            --card-bg: #111e38;
            --border: #1e293b;
            --primary: #38bdf8;
            --text: #f1f5f9;
            --text-muted: #94a3b8;
        }}
        * {{ box-sizing: border-box; }}
        body {{ font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: var(--bg); color: var(--text); padding: 16px; margin: 0; }}
        .header {{ display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; border-bottom: 1px solid var(--border); padding-bottom: 16px; margin-bottom: 16px; }}
        h1 {{ font-size: 1.25rem; margin: 0; color: var(--primary); display: flex; align-items: center; gap: 8px; }}
        
        .stats-grid {{ display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 10px; margin-bottom: 16px; }}
        .stat-card {{ background: var(--card-bg); border: 1px solid var(--border); border-radius: 8px; padding: 10px 14px; }}
        .stat-label {{ font-size: 0.75rem; color: var(--text-muted); text-transform: uppercase; }}
        .stat-val {{ font-size: 1.3rem; font-weight: bold; margin-top: 4px; }}
        .stat-iphone {{ color: #38bdf8; }}
        .stat-ipad {{ color: #a855f7; }}
        .stat-pc {{ color: #34d399; }}
        
        .nav-controls {{ display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-bottom: 14px; justify-content: space-between; }}
        .tab-group {{ display: inline-flex; background: #0f172a; border: 1px solid var(--border); border-radius: 8px; padding: 3px; gap: 4px; }}
        .tab-btn {{ background: transparent; color: var(--text-muted); border: none; padding: 6px 14px; border-radius: 6px; cursor: pointer; font-size: 0.85rem; font-weight: 600; text-decoration: none; display: inline-flex; align-items: center; gap: 6px; }}
        .tab-btn.active {{ background: #0284c7; color: white; }}
        .tab-btn:hover:not(.active) {{ color: #fff; background: rgba(255,255,255,0.05); }}
        
        .action-btns {{ display: flex; gap: 8px; }}
        .btn {{ background: #1e293b; color: #cbd5e1; border: 1px solid #334155; padding: 6px 14px; border-radius: 6px; cursor: pointer; font-size: 0.85rem; font-weight: 600; text-decoration: none; display: inline-flex; align-items: center; gap: 6px; }}
        .btn:hover {{ background: #334155; color: white; }}
        .btn-primary {{ background: #0284c7; border-color: #0284c7; color: white; }}
        .btn-primary:hover {{ background: #0369a1; }}
        
        .table-container {{ overflow-x: auto; background: var(--card-bg); border-radius: 10px; border: 1px solid var(--border); box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.2); }}
        table {{ width: 100%; border-collapse: collapse; font-size: 0.82rem; text-align: left; }}
        th, td {{ padding: 10px 12px; border-bottom: 1px solid var(--border); }}
        th {{ background: #162447; color: var(--text-muted); font-weight: 600; text-transform: uppercase; font-size: 0.72rem; letter-spacing: 0.05em; }}
        tr:hover {{ background: rgba(56, 189, 248, 0.05); }}
        
        .row-iphone {{ background: rgba(56, 189, 248, 0.03); }}
        .row-ipad {{ background: rgba(168, 85, 247, 0.03); }}
        .row-bot {{ opacity: 0.6; }}
        
        .badge {{ padding: 2px 8px; border-radius: 4px; font-weight: bold; font-size: 0.72rem; display: inline-block; }}
        .badge.method {{ background: #1e293b; color: #38bdf8; }}
        .badge.status-ok {{ background: rgba(34, 197, 94, 0.2); color: #4ade80; }}
        .badge.status-err {{ background: rgba(239, 68, 68, 0.2); color: #f87171; }}
        .badge.bot-tag {{ background: rgba(245, 158, 11, 0.2); color: #fbbf24; font-size: 0.65rem; margin-left: 4px; }}
        
        .ts {{ white-space: nowrap; color: #cbd5e1; font-family: monospace; font-size: 0.8rem; }}
        .path {{ color: #38bdf8; background: rgba(0,0,0,0.3); padding: 2px 6px; border-radius: 4px; font-size: 0.8rem; }}
        .host {{ color: #94a3b8; font-size: 0.75rem; }}
        .ua {{ max-width: 200px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: #64748b; font-size: 0.75rem; }}
        code {{ background: rgba(0,0,0,0.3); padding: 2px 6px; border-radius: 4px; color: #f59e0b; font-size: 0.8rem; }}
        .empty {{ text-align: center; padding: 40px; color: #64748b; font-size: 0.95rem; }}
        .filter-info {{ font-size: 0.8rem; color: #64748b; margin-top: 4px; }}
    </style>
</head>
<body>
    <div class="header">
        <div>
            <h1>☀️ クルーズ日和 リアルタイムアクセスログ</h1>
            <div class="filter-info">
                {"🛡️ Bot・ヘルスチェック除外中 (ユーザーアクセスのみ表示)" if not show_all else "🤖 全件表示中 (Bot・ヘルスチェック含む)"} | 自動更新 (5秒毎)
            </div>
        </div>
        <div class="action-btns">
            <a href="/" class="btn">🏠 アプリへ戻る</a>
            <a href="javascript:location.reload();" class="btn btn-primary">🔄 手動更新</a>
        </div>
    </div>

    <div class="stats-grid">
        <div class="stat-card">
            <div class="stat-label">📱 iPhone</div>
            <div class="stat-val stat-iphone">{iphone_count} <small style="font-size:0.75rem; color:#64748b;">件</small></div>
        </div>
        <div class="stat-card">
            <div class="stat-label">📱 iPad</div>
            <div class="stat-val stat-ipad">{ipad_count} <small style="font-size:0.75rem; color:#64748b;">件</small></div>
        </div>
        <div class="stat-card">
            <div class="stat-label">💻 Mac / PC</div>
            <div class="stat-val stat-pc">{mac_count + win_count + android_count} <small style="font-size:0.75rem; color:#64748b;">件</small></div>
        </div>
        <div class="stat-card">
            <div class="stat-label">👥 ユーザー総アクセス</div>
            <div class="stat-val" style="color:#f8fafc;">{len(user_logs)} <small style="font-size:0.75rem; color:#64748b;">件</small></div>
        </div>
    </div>

    <div class="nav-controls">
        <div class="tab-group">
            <a href="/logs" class="tab-btn {'active' if not show_all else ''}">
                👤 ユーザーアクセスのみ ({len(user_logs)})
            </a>
            <a href="/logs?all=1" class="tab-btn {'active' if show_all else ''}">
                🤖 全ログ・Bot含む ({len(all_logs)})
            </a>
        </div>
    </div>

    <div class="table-container">
        <table>
            <thead>
                <tr>
                    <th>日時 (JST)</th>
                    <th>端末種別</th>
                    <th>IPアドレス</th>
                    <th>メソッド</th>
                    <th>リクエストパス</th>
                    <th>ステータス</th>
                    <th>接続先Host</th>
                    <th>User-Agent</th>
                </tr>
            </thead>
            <tbody>
                {rows_html if rows_html else '<tr><td colspan="8" class="empty">該当するアクセスログはありません</td></tr>'}
            </tbody>
        </table>
    </div>
    <script>
        setTimeout(() => {{ window.location.reload(); }}, 5000);
    </script>
</body>
</html>"""
        return html.encode("utf-8")

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def do_GET(self):
        start_time = time.time()
        parsed_url = urllib.parse.urlparse(self.path)
        path = parsed_url.path
        query_params = urllib.parse.parse_qs(parsed_url.query)

        # ログ確認用エンドポイント (HTML画面)
        if path == "/logs":
            show_all = query_params.get("all", ["0"])[0] in ["1", "true"]
            body = self._render_logs_html(show_all=show_all)
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return

        # ログ確認用 JSON API
        if path == "/api/logs":
            show_all = query_params.get("all", ["0"])[0] in ["1", "true"]
            filtered = RECENT_LOGS if show_all else [item for item in RECENT_LOGS if not item.get("isBot", False)]
            self._send_json_response({"success": True, "total": len(filtered), "logs": filtered}, 200)
            return

        # ヘルスチェック (ログ記録はスキップ)
        if path in ["/api/health", "/health", "/healthz"]:
            self._send_json_response({"status": "ok", "service": "クルーズ日和 API", "version": "1.0.0"}, 200)
            return

        # REST API Routes
        if path == "/api/ships":
            self._send_json_response({"success": True, "ships": CRUISE_SHIPS}, 200, start_time)
            return

        elif path == "/api/available-cruises":
            raw_ship = query_params.get("shipId", [""])[0]
            ship_id = urllib.parse.unquote(raw_ship, encoding="utf-8")
            cruises = get_available_official_cruises(ship_id if ship_id else None)
            self._send_json_response({"success": True, "cruises": cruises}, 200, start_time)
            return

        elif path == "/api/weather":
            raw_port = query_params.get("port", ["那覇"])[0]
            force_refresh = query_params.get("force", ["false"])[0].lower() in ["true", "1"]
            port = urllib.parse.unquote(raw_port, encoding="utf-8")
            weather_data = get_weather_for_port(port, force_refresh=force_refresh)
            self._send_json_response({"success": True, "provider": "jma", "data": weather_data}, 200, start_time)
            return

        elif path == "/api/ports":
            ports_summary = []
            for k, v in PORT_JMA_MAP.items():
                guide = PORT_GUIDE_DB.get(k, {})
                ports_summary.append({
                    "name": k,
                    "fullName": v.get("name", k),
                    "lat": v.get("lat"),
                    "lng": v.get("lng"),
                    "code": v.get("code"),
                    "guide": guide
                })
            self._send_json_response({"success": True, "ports": ports_summary}, 200, start_time)
            return

        elif path == "/api/packing-list":
            self._send_json_response({"success": True, "categories": DEFAULT_PACKING_ITEMS}, 200, start_time)
            return


        # index.html の動的キャッシュバスター配信
        if path in ["/", "/index.html"]:
            html_path = os.path.join(FRONTEND_DIR, "index.html")
            try:
                with open(html_path, "r", encoding="utf-8") as f:
                    html_content = f.read()
                ts_now = int(time.time() * 1000)
                html_content = re.sub(r"\?v=[a-zA-Z0-9_]+", f"?v={ts_now}", html_content)
                body = html_content.encode("utf-8")
                self.send_response(200)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.send_header("Content-Length", str(len(body)))
                self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
                self.send_header("Pragma", "no-cache")
                self.send_header("Expires", "0")
                self.end_headers()
                self.wfile.write(body)
                self._log_request(200, start_time)
                return
            except Exception as e:
                print(f"Error serving index.html: {e}")

        # yahoo.html の動的キャッシュバスター配信
        if path in ["/yahoo", "/yahoo.html"]:
            html_path = os.path.join(FRONTEND_DIR, "yahoo.html")
            try:
                with open(html_path, "r", encoding="utf-8") as f:
                    html_content = f.read()
                ts_now = int(time.time() * 1000)
                html_content = re.sub(r"\?v=[a-zA-Z0-9_]+", f"?v={ts_now}", html_content)
                body = html_content.encode("utf-8")
                self.send_response(200)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.send_header("Content-Length", str(len(body)))
                self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
                self.send_header("Pragma", "no-cache")
                self.send_header("Expires", "0")
                self.end_headers()
                self.wfile.write(body)
                self._log_request(200, start_time)
                return
            except Exception as e:
                print(f"Error serving yahoo.html: {e}")

        # その他の静的ファイル配信
        res = super().do_GET()
        # 静的ファイルのアクセスログも記録
        self._log_request(200, start_time)
        return res

    def do_POST(self):
        start_time = time.time()
        parsed_url = urllib.parse.urlparse(self.path)
        path = parsed_url.path

        if path in ["/api/itinerary", "/api/itinerary/yahoo"]:
            content_len = int(self.headers.get("Content-Length", 0))
            post_body = self.rfile.read(content_len)
            try:
                payload = json.loads(post_body.decode("utf-8")) if post_body else {}
            except Exception:
                payload = {}

            ship_name = payload.get("shipName", "MSCベリッシマ")
            departure_date = payload.get("departureDate", "")
            cruise_id = payload.get("cruiseId", None)
            force_refresh = payload.get("forceRefresh", False)
            provider = "yahoo" if path == "/api/itinerary/yahoo" else payload.get("provider", "jma").lower()

            # 公式サイト・専業旅行社掲載データを厳格に検索
            result = find_official_itinerary(ship_name, departure_date, cruise_id)
            
            if not result.get("found"):
                # 該当が見つからない場合は推測せず、その旨を返却
                self._send_json_response({
                    "success": True,
                    "found": False,
                    "data": result
                }, 200, start_time)
                return

            itinerary = result
            
            # 各寄港地の気象データ（指定プロバイダ）を付与
            enriched_schedule = []
            latest_weather_fetched_at = ""
            latest_report_display = ""
            is_all_cached = True

            for day in itinerary["schedule"]:
                port_name = day["port"]
                weather_info = None
                if day["type"] in ["port", "departure", "arrival"]:
                    if provider == "yahoo":
                        weather_info = get_yahoo_weather_for_port(port_name, force_refresh=force_refresh)
                    else:
                        weather_info = get_weather_for_port(port_name, force_refresh=force_refresh)

                    if weather_info:
                        if not weather_info.get("cached", False):
                            is_all_cached = False
                        if not latest_weather_fetched_at and weather_info.get("fetchedAt"):
                            latest_weather_fetched_at = weather_info["fetchedAt"]
                        if not latest_report_display and weather_info.get("reportDisplay"):
                            latest_report_display = weather_info["reportDisplay"]
                elif day["type"] == "sea":
                    weather_info = None
                
                day_copy = dict(day)
                day_copy["weather"] = weather_info
                
                port_info = PORT_JMA_MAP.get(port_name)
                if port_info:
                    day_copy["lat"] = port_info["lat"]
                    day_copy["lng"] = port_info["lng"]
                
                enriched_schedule.append(day_copy)

            now_jst = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9)))
            now_jst_str = now_jst.strftime("%Y/%m/%d %H:%M:%S")

            itinerary["schedule"] = enriched_schedule
            itinerary["weatherProvider"] = provider
            itinerary["weatherFetchedAt"] = latest_weather_fetched_at or now_jst_str
            itinerary["weatherReportDisplay"] = latest_report_display or now_jst.strftime("%m/%d %H:%M")
            itinerary["isFromCache"] = is_all_cached

            self._send_json_response({
                "success": True,
                "found": True,
                "itinerary": itinerary
            }, 200, start_time)
            return

        elif path == "/api/parse-itinerary-text":
            content_len = int(self.headers.get("Content-Length", 0))
            post_body = self.rfile.read(content_len)
            try:
                payload = json.loads(post_body.decode("utf-8")) if post_body else {}
            except Exception:
                payload = {}

            raw_text = payload.get("rawText", "")
            ship_hint = payload.get("shipName", "")
            force_refresh = payload.get("forceRefresh", False)

            itinerary = parse_pasted_itinerary(raw_text, ship_hint)
            
            # 各寄港地の気象データ付与
            enriched_schedule = []
            latest_weather_fetched_at = ""
            latest_report_display = ""
            is_all_cached = True

            for day in itinerary["schedule"]:
                port_name = day["port"]
                weather_info = None
                if day["type"] in ["port", "departure", "arrival"]:
                    weather_info = get_weather_for_port(port_name, force_refresh=force_refresh)
                    if weather_info:
                        if not weather_info.get("cached", False):
                            is_all_cached = False
                        if not latest_weather_fetched_at and weather_info.get("fetchedAt"):
                            latest_weather_fetched_at = weather_info["fetchedAt"]
                        if not latest_report_display and weather_info.get("reportDisplay"):
                            latest_report_display = weather_info["reportDisplay"]
                elif day["type"] == "sea":
                    weather_info = None
                
                day_copy = dict(day)
                day_copy["weather"] = weather_info
                
                port_info = PORT_JMA_MAP.get(port_name)
                if port_info:
                    day_copy["lat"] = port_info["lat"]
                    day_copy["lng"] = port_info["lng"]
                
                enriched_schedule.append(day_copy)

            now_jst = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9)))
            now_jst_str = now_jst.strftime("%Y/%m/%d %H:%M:%S")

            itinerary["schedule"] = enriched_schedule
            itinerary["weatherProvider"] = "jma"
            itinerary["weatherFetchedAt"] = latest_weather_fetched_at or now_jst_str
            itinerary["weatherReportDisplay"] = latest_report_display or now_jst.strftime("%m/%d %H:%M")
            itinerary["isFromCache"] = is_all_cached

            self._send_json_response({
                "success": True,
                "found": True,
                "itinerary": itinerary
            }, 200, start_time)
            return

        self._send_json_response({"error": "Endpoint not found"}, 404, start_time)

def run_server(port=PORT):
    server_address = ("", port)
    httpd = HTTPServer(server_address, CruiseRequestHandler)
    print(f"☀️ クルーズ日和 Server started on http://localhost:{port}")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nStopping server...")
        httpd.server_close()

if __name__ == "__main__":
    import sys
    port = int(sys.argv[1]) if len(sys.argv) > 1 else PORT
    run_server(port)
