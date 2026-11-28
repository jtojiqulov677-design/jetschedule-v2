# JetSchedule V2 — Web Dockerfile
# Next.js 16 frontend on Node 22-alpine
#
# Build:  docker build -t jetschedule-web ./apps/web
# Run:    docker run -p 3000:3000 jetschedule-web

FROM node:22-alpine

WORKDIR /app

# Install dependencies (cached layer unless package*.json changes)
COPY package*.json ./
RUN npm ci

# Copy application code
COPY . .

EXPOSE 3000

CMD ["npm", "run", "dev"]
