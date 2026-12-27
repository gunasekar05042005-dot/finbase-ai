FROM node:22-bookworm-slim AS web
WORKDIR /build
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM python:3.11-slim-bookworm
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PORT=8000 HOME=/home/app
RUN apt-get update && apt-get install -y --no-install-recommends libgomp1 && rm -rf /var/lib/apt/lists/* && useradd -m -u 1000 app
WORKDIR /app
COPY requirements.txt ./
RUN pip install --no-cache-dir --index-url https://download.pytorch.org/whl/cpu torch && pip install --no-cache-dir -r requirements.txt
COPY --chown=app:app backend/app/ backend/app/
COPY --from=web --chown=app:app /build/dist/ frontend/dist/
COPY run_finbase.py container_start.py ./
RUN mkdir -p backend/data backend/vector_store && chown -R app:app backend
USER app
EXPOSE 8000
CMD ["python", "container_start.py"]
