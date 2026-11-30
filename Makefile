# JetSchedule V2 — common commands

.PHONY: start dev install push test lint db db-stop help
.DEFAULT_GOAL := help

start: ## Install, update the database and run the app (macOS)
	./start.command

install: ## Install dependencies
	cd apps/web && npm install

dev: ## Run the app (http://localhost:3000)
	cd apps/web && npm run dev

push: ## Apply prisma/schema.prisma to the database: make push DATABASE_URL=...
	cd apps/web && DATABASE_URL="$(DATABASE_URL)" npx prisma db push

test: ## Solver and diagnostics checks
	cd apps/web && node scripts/test.cjs

lint: ## Lint the web app
	cd apps/web && npm run lint

db: ## Start a local PostgreSQL in Docker (optional)
	docker compose up -d

db-stop: ## Stop the Docker PostgreSQL
	docker compose down

help: ## Show this help
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-10s\033[0m %s\n", $$1, $$2}'
