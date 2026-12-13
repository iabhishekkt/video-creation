FROM python:3.12-slim

# Install Node 20, FFmpeg, Chromium deps for Remotion 1080x1920 rendering
RUN apt-get update && apt-get install -y --no-install-recommends \
    curl ca-certificates ffmpeg gnupg \
    libnss3 libatk1.0-0 libatk-bridge2.0-0 libcups2 libdrm2 libxkbcommon0 \
    libxcomposite1 libxdamage1 libxfixes3 libxrandr2 libgbm1 libasound2t64 \
    libpango-1.0-0 libcairo2 \
    && curl -fsSL https://deb.nodesource.com/setup_20.x | bash - \
    && apt-get install -y --no-install-recommends nodejs \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Python deps
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

# Studio Remotion + Dashboard build
COPY studio/package*.json ./studio/
RUN npm --prefix studio ci
COPY studio/ ./studio/
RUN npm --prefix studio run build

# Backend app
COPY fern_studio/ ./fern_studio/
COPY director/ ./director/

ENV PYTHONUNBUFFERED=1
ENV AUTH_REQUIRED=1

EXPOSE 8765

CMD ["sh", "-c", "uvicorn fern_studio.server:app --host 0.0.0.0 --port ${PORT:-8765}"]
