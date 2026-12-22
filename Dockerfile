FROM python:3.11-slim

WORKDIR /app

# ソースコード配置
RUN mkdir -p /app/data
COPY backend/ /app/backend/
COPY frontend/ /app/frontend/

# ポート公開
EXPOSE 8080

# ヘルスチェック
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD python3 -c "import urllib.request; urllib.request.urlopen('http://localhost:8080/api/health')" || exit 1

# サーバー起動
CMD ["python3", "backend/server.py", "8080"]
