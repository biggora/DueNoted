# Docker Quick Start Guide

## SQLite (Default)

```bash
# 1. Setup environment
cp .env.example .env
# Edit .env and set JWT_SECRET and CRON_SECRET

# 2. Start
docker-compose up -d

# 3. Access
http://localhost:3000
```

## PostgreSQL

```bash
# 1. Setup environment
cp .env.example .env
# Edit .env:
#   DB_TYPE=postgresql
#   DB_PASSWORD=your_secure_password

# 2. Start
docker-compose -f docker-compose.postgres.yml up -d

# 3. Access
http://localhost:3000
```

## MySQL

```bash
# 1. Setup environment
cp .env.example .env
# Edit .env:
#   DB_TYPE=mysql
#   DB_PASSWORD=your_secure_password
#   DB_ROOT_PASSWORD=your_root_password

# 2. Start
docker-compose -f docker-compose.mysql.yml up -d

# 3. Access
http://localhost:3000
```

## Common Commands

```bash
# View logs
docker-compose logs -f app

# Stop services
docker-compose down

# Restart services
docker-compose restart

# Rebuild
docker-compose up -d --build

# Run migrations
docker-compose exec app pnpm run db:migrate

# Seed database
docker-compose exec app pnpm run db:seed

# Reset database
docker-compose exec app pnpm run db:reset
```

## Health Check

```bash
# Check container health
docker-compose ps

# Health endpoint
curl http://localhost:3000/api/health
```

## Profiles

```bash
# SQLite only
docker-compose up -d

# PostgreSQL only
docker-compose --profile postgres up -d

# MySQL only
docker-compose --profile mysql up -d

# All databases
docker-compose --profile multi up -d
```
