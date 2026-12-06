.PHONY: dev down check check-be check-fe e2e

COMPOSE_DEV = docker compose -f deploy/compose.dev.yaml
COMPOSE_E2E = docker compose -f deploy/compose.e2e.yaml
SHA = $(shell git rev-parse HEAD)

dev:
	$(COMPOSE_DEV) up --build

down:
	$(COMPOSE_DEV) down

check: check-be check-fe

check-be:
	$(COMPOSE_DEV) run --rm --build api sh -c \
	  "ruff check . && ruff format --check . && pytest"

check-fe:
	cd frontend && npm ci && npm run check

e2e:
	COMMIT_SHA=$(SHA) $(COMPOSE_E2E) up --build --wait -d
	sh deploy/smoke.sh http://localhost:8080 $(SHA); s=$$?; \
	$(COMPOSE_E2E) down -v; exit $$s
