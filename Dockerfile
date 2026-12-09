FROM python:3.12-slim-bookworm@sha256:44cf1793efa7c7a476bb0f2cff81443f4a072c90c1cb127e2924933daa3e8c64
COPY --from=denoland/deno:bin-2.9.9@sha256:74bca2de49326b26819757c96ba4f88a1dc38e4e63e02793a34891a5f5e704b9 /deno /usr/local/bin/deno
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY runner/requirements.txt /tmp/requirements.txt
RUN pip install --no-cache-dir -r /tmp/requirements.txt && pip install --no-cache-dir --no-deps basic-pitch==0.4.0
COPY runner /app/runner
COPY scripts/import-song.py /app/scripts/import-song.py
COPY public/data/songs.json /app/public/data/songs.json
COPY public/media/performance.mp4 /app/public/media/performance.mp4
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 OPENBLAS_NUM_THREADS=1 TAB_SESSION_BIND=0.0.0.0 TAB_SESSION_JOB_ROOT=/jobs TAB_SESSION_RUNTIME=cloudflare-container
EXPOSE 4191
CMD ["python","runner/service.py"]
