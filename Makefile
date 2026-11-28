# ============================================================
# JetSchedule V2 — Makefile
# Common development commands
# ============================================================

.PHONY: dev build stop restart logs clean \
        migrate test lint \
        shell-api shell-web \
        db-reset help

# Default target
.DEFAULT_GOAL := help

# ── Docker Compose ───────────────────────────────────────────

dev: ## Start all services in detached mode
	docker-compose up -d

build: ## Build (or rebuild) all Docker images
	docker-compose build

stop: ## Stop all services
	docker-compose down

restart: ## Restart all services
	docker-compose down
	docker-compose up -d

logs: ## Tail logs from all services
	docker-compose logs -f

logs-api: ## Tail API logs only
	docker-compose logs -f api

logs-web: ## Tail Web logs only
	docker-compose logs -f web

infra: ## Start only Postgres and Redis (for local dev)
	docker-compose up -d postgres redis

clean: ## Stop services and remove volumes (deletes DB data!)
	docker-compose down -v

# ── Database ─────────────────────────────────────────────────

migrate: ## Run Alembic migrations (inside API container)
	docker-compose exec api alembic upgrade head

migrate-create: ## Create a new migration: make migrate-create MSG="add users table"
	docker-compose exec api alembic revision --autogenerate -m "$(MSG)"

db-reset: ## Drop and recreate the database (destructive!)
	docker-compose down -v
	docker-compose up -d postgres redis
	@echo "Waiting for PostgreSQL to be ready..."
	@sleep 3
	docker-compose up -d api
	@sleep 2
	docker-compose exec api alembic upgrade head
	@echo "Database reset complete."

# ── Testing ──────────────────────────────────────────────────

test: ## Run all tests (backend + frontend)
	docker-compose exec api pytest -v
	docker-compose exec web npm test

test-api: ## Run backend tests only
	docker-compose exec api pytest -v

test-web: ## Run frontend tests only
	docker-compose exec web npm test

# ── Linting ──────────────────────────────────────────────────

lint: ## Lint backend + frontend
	docker-compose exec api ruff check .
	docker-compose exec web npm run lint

lint-fix: ## Auto-fix lint issues
	docker-compose exec api ruff check --fix .
	docker-compose exec web npm run lint -- --fix

# ── Shell Access ─────────────────────────────────────────────

shell-api: ## Open a bash shell in the API container
	docker-compose exec api bash

shell-web: ## Open a sh shell in the Web container
	docker-compose exec web sh

shell-db: ## Open psql shell in the Postgres container
	docker-compose exec postgres psql -U jetschedule -d jetschedule

# ── Help ─────────────────────────────────────────────────────

help: ## Show this help
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | \
		awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-18s\033[0m %s\n", $$1, $$2}'
