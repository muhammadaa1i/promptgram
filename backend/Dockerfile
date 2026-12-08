# syntax=docker/dockerfile:1
# Targets: `dev` (flask reload, test tools) and `prod` (gunicorn).
FROM python:3.15-slim AS base
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1
WORKDIR /app
COPY requirements.txt .
RUN pip install -r requirements.txt

FROM base AS dev
COPY requirements-dev.txt .
RUN pip install -r requirements-dev.txt
COPY . .
ENV FLASK_APP=wsgi:app
EXPOSE 8000
CMD ["flask", "run", "--host=0.0.0.0", "--port=8000", "--reload", \n     "--no-debugger"]

FROM base AS prod
RUN useradd --create-home --uid 10001 app \
 && mkdir -p /data/uploads \
 && chown app:app /data/uploads
COPY --chown=app:app app/ app/
COPY --chown=app:app migrations/ migrations/
COPY --chown=app:app wsgi.py .
ARG COMMIT_SHA=unknown
ENV COMMIT_SHA=${COMMIT_SHA} \
    FLASK_APP=wsgi:app
USER app
EXPOSE 8000
HEALTHCHECK --interval=10s --timeout=3s --retries=3 \
  CMD python -c "import urllib.request as u; u.urlopen('http://127.0.0.1:8000/api/health', timeout=2)"
CMD ["gunicorn", "--bind=0.0.0.0:8000", "--workers=3", \
     "--access-logfile=-", "wsgi:app"]
