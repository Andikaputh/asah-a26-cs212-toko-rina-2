FROM node:20-bookworm-slim

WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 \
    python3-pip \
    python3-venv \
    ca-certificates \
  && rm -rf /var/lib/apt/lists/*

COPY fullstack/backend/package*.json ./fullstack/backend/
RUN cd /app/fullstack/backend && npm install --omit=dev

COPY ai-engineering/fastapi-service/requirements.txt ./ai-engineering/fastapi-service/
RUN python3 -m venv /opt/venv \
  && /opt/venv/bin/pip install --no-cache-dir -r /app/ai-engineering/fastapi-service/requirements.txt

COPY fullstack/backend ./fullstack/backend
COPY ai-engineering ./ai-engineering
COPY data-science ./data-science
COPY integration-ds-ai ./integration-ds-ai
COPY integration-fs-bridge ./integration-fs-bridge
COPY start-hf.sh ./start-hf.sh

RUN sed -i 's/\r$//' /app/start-hf.sh && chmod +x /app/start-hf.sh

ENV PORT=7860 \
    DB_MODE=ONLINE \
    AI_FASTAPI_URL=http://127.0.0.1:8000 \
    PATH="/opt/venv/bin:$PATH"

EXPOSE 7860

CMD ["/bin/sh", "/app/start-hf.sh"]
