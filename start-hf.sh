#!/bin/sh
set -e

export PORT="${PORT:-7860}"
export DB_MODE="${DB_MODE:-ONLINE}"
export AI_FASTAPI_URL="${AI_FASTAPI_URL:-http://127.0.0.1:8000}"

echo "Starting RinaFlow FastAPI AI Service on 127.0.0.1:8000..."
cd /app/ai-engineering/fastapi-service
uvicorn main:app --host 127.0.0.1 --port 8000 &

sleep 2

echo "Starting RinaFlow Express POS Backend on 0.0.0.0:${PORT}..."
cd /app/fullstack/backend
exec node server.js
