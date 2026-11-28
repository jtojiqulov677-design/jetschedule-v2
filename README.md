# JetSchedule V2

**Maktablar uchun dars jadvali platformasi** — a modern school timetable platform.

## Tech Stack

| Layer     | Technology                  |
|-----------|-----------------------------|
| Backend   | FastAPI (Python 3.9)        |
| Frontend  | Next.js 16 (Node 22+)      |
| Database  | PostgreSQL 16               |
| Cache     | Redis 7                     |
| Infra     | Docker Compose              |

## Quick Start (Docker)

```bash
# 1. Clone and enter the project
git clone <repo-url> jetschedule-v2
cd jetschedule-v2

# 2. Copy environment file
cp .env.example .env

# 3. Start everything
docker-compose up -d

# 4. Open in browser
#    Frontend:  http://localhost:3000
#    API docs:  http://localhost:8000/docs
```

To stop:

```bash
docker-compose down        # keep data
docker-compose down -v     # remove volumes too
```

## Manual Setup (without Docker)

### Backend

```bash
cd apps/api
python3.9 -m venv venv
source venv/bin/activate
pip install -r requirements.txt

# Run migrations
alembic upgrade head

# Start dev server
uvicorn app.main:app --reload --port 8000
```

### Frontend

```bash
cd apps/web
npm install
npm run dev
```

> Make sure PostgreSQL and Redis are running locally, or start just the infra:
> `docker-compose up -d postgres redis`

## Makefile Commands

```bash
make dev        # Start all services via Docker Compose
make build      # Build Docker images
make stop       # Stop all services
make migrate    # Run Alembic migrations inside the API container
make test       # Run backend + frontend tests
make lint       # Lint backend + frontend
make logs       # Tail all container logs
make clean      # Stop services and remove volumes
make shell-api  # Open a shell in the API container
make shell-web  # Open a shell in the Web container
```

## Project Structure

```
jetschedule-v2/
├── apps/
│   ├── api/              # FastAPI backend
│   │   ├── app/          # Application package
│   │   ├── alembic/      # Database migrations
│   │   ├── tests/        # Backend tests
│   │   ├── Dockerfile
│   │   └── requirements.txt
│   └── web/              # Next.js frontend
│       ├── src/           # Source code
│       ├── public/        # Static assets
│       ├── Dockerfile
│       └── package.json
├── docker-compose.yml
├── Makefile
├── .env.example
├── .gitignore
└── README.md
```

## Environment Variables

See [`.env.example`](.env.example) for all required variables and descriptions.

## License

Private — All rights reserved.
