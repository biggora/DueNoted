# Docker Deployment Guide for DueNoted

DueNoted supports multiple database backends with easy switching via environment variables.

## Prerequisites

- Docker 20.10+
- Docker Compose 2.0+

## Quick Start

### 1. Using SQLite (Default - Simplest)

SQLite is the default database and requires no additional setup.

```bash
# Copy environment file
cp .env.example .env

# Edit .env and set your secrets
# JWT_SECRET=your_secure_random_string
# CRON_SECRET=your_secure_cron_secret

# Start the application
docker-compose up -d

# Check logs
docker-compose logs -f app
```

The SQLite database will be stored in `./data/duenoted.db`.

### 2. Using PostgreSQL

PostgreSQL is recommended for production environments.

```bash
# Copy environment file
cp .env.example .env

# Edit .env and configure:
# DB_TYPE=postgresql
# DB_HOST=postgres
# DB_PORT=5432
# DB_NAME=duenoted
# DB_USER=duenoted
# DB_PASSWORD=your_secure_password

# Start with PostgreSQL
docker-compose -f docker-compose.yml -f docker-compose.postgres.yml up -d

# Check logs
docker-compose logs -f app
docker-compose logs -f postgres
```

### 3. Using MySQL

```bash
# Copy environment file
cp .env.example .env

# Edit .env and configure:
# DB_TYPE=mysql
# DB_HOST=mysql
# DB_PORT=3306
# DB_NAME=duenoted
# DB_USER=duenoted
# DB_PASSWORD=your_secure_password
# DB_ROOT_PASSWORD=your_secure_root_password

# Start with MySQL
docker-compose -f docker-compose.yml -f docker-compose.mysql.yml up -d

# Check logs
docker-compose logs -f app
docker-compose logs -f mysql
```

## Environment Variables

### Application Settings

| Variable               | Default    | Description                       |
| ---------------------- | ---------- | --------------------------------- |
| `NEXT_PUBLIC_APP_NAME` | DueNoted   | Application name                  |
| `APP_PORT`             | 3000       | Application port                  |
| `JWT_SECRET`           | _required_ | JWT signing secret (min 32 chars) |
| `JWT_EXPIRES_IN`       | 15m        | JWT token expiration              |
| `CRON_SECRET`          | _required_ | Secret for cron endpoints         |

### Database Configuration

| Variable       | Default                 | Description                               |
| -------------- | ----------------------- | ----------------------------------------- |
| `DB_TYPE`      | sqlite                  | Database type (sqlite\|postgresql\|mysql) |
| `DATABASE_URL` | file:./data/duenoted.db | Database connection URL                   |
| `DB_HOST`      | localhost               | Database host (for PostgreSQL/MySQL)      |
| `DB_PORT`      | 5432/3306               | Database port                             |
| `DB_NAME`      | duenoted                | Database name                             |
| `DB_USER`      | duenoted                | Database user                             |
| `DB_PASSWORD`  | _required_              | Database password                         |
| `DB_SCHEMA`    | public                  | PostgreSQL schema                         |
| `DB_SSL`       | false                   | Use SSL for connection                    |
| `DB_POOL_MIN`  | 2                       | Minimum connection pool size              |
| `DB_POOL_MAX`  | 10                      | Maximum connection pool size              |

### Email Configuration (Optional)

| Variable    | Default | Description      |
| ----------- | ------- | ---------------- |
| `SMTP_HOST` | -       | SMTP server host |
| `SMTP_PORT` | 587     | SMTP server port |
| `SMTP_USER` | -       | SMTP username    |
| `SMTP_PASS` | -       | SMTP password    |

## Docker Compose Profiles

Docker Compose profiles allow you to run different database configurations:

```bash
# SQLite only (default)
docker-compose up -d

# PostgreSQL only
docker-compose --profile postgres up -d

# MySQL only
docker-compose --profile mysql up -d

# All databases (multi-database setup)
docker-compose --profile multi up -d
```

## Container Management

### View Logs

```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f app
docker-compose logs -f cron
docker-compose logs -f postgres
docker-compose logs -f mysql
```

### Restart Services

```bash
# Restart all
docker-compose restart

# Restart specific service
docker-compose restart app
```

### Stop Services

```bash
# Stop all
docker-compose down

# Stop and remove volumes
docker-compose down -v
```

### Rebuild Image

```bash
# Rebuild and restart
docker-compose up -d --build
```

## Health Checks

The application includes built-in health checks using Node.js (no wget required):

```bash
# Check health status
docker-compose ps

# The app service has a health check at:
# http://localhost:3000/api/health

# Manual health check
curl http://localhost:3000/api/health
```

**Health Endpoint Responses:**

- **Healthy** (200 OK): Database connection working

  ```json
  {
    "status": "healthy",
    "timestamp": "2024-01-01T00:00:00.000Z"
  }
  ```

- **Degraded** (200 OK): App running but database disconnected
  ```json
  {
    "status": "degraded",
    "database": "disconnected",
    "error": "Connection refused",
    "timestamp": "2024-01-01T00:00:00.000Z"
  }
  ```

**Note:** The healthcheck always returns 200 OK to ensure containers aren't killed during temporary database issues. This is ideal for:

- Kubernetes/Docker Swarm orchestration
- Blue-green deployments
- Rolling updates
- Zero-downtime deployments

## Database Migration

Docker containers run migrations automatically on startup. To manually run migrations:

```bash
# Enter the app container
docker-compose exec app sh

# Run migrations
npm run db:migrate

# Seed database
npm run db:seed

# Reset database
npm run db:reset
```

## Switching Databases

To switch between databases:

1. **Stop current setup:**

   ```bash
   docker-compose down -v
   ```

2. **Update `.env` file:**

   ```bash
   # For PostgreSQL
   DB_TYPE=postgresql
   DB_HOST=postgres
   # ... other PostgreSQL settings

   # For MySQL
   DB_TYPE=mysql
   DB_HOST=mysql
   # ... other MySQL settings

   # For SQLite
   DB_TYPE=sqlite
   DATABASE_URL=file:./data/duenoted.db
   ```

3. **Start with new database:**

   ```bash
   # PostgreSQL
   docker-compose -f docker-compose.yml -f docker-compose.postgres.yml up -d

   # MySQL
   docker-compose -f docker-compose.yml -f docker-compose.mysql.yml up -d

   # SQLite
   docker-compose up -d
   ```

## Production Considerations

### Security

1. **Change all default passwords** in production
2. **Use strong secrets** for JWT_SECRET and CRON_SECRET
3. **Enable SSL** for database connections in production
4. **Use Docker secrets** for sensitive data:

   ```yaml
   services:
     app:
       secrets:
         - jwt_secret
         - db_password

   secrets:
     jwt_secret:
       external: true
     db_password:
       external: true
   ```

### Performance

1. **Adjust connection pools** based on your load:

   ```bash
   DB_POOL_MIN=5
   DB_POOL_MAX=20
   ```

2. **Use external database services** for production:
   - AWS RDS
   - Google Cloud SQL
   - Azure Database for PostgreSQL/MySQL

3. **Enable Docker resource limits**:
   ```yaml
   services:
     app:
       deploy:
         resources:
           limits:
             cpus: '2'
             memory: 2G
           reservations:
             cpus: '1'
             memory: 1G
   ```

### Backups

#### SQLite Backup

```bash
# Backup SQLite database
docker-compose exec app cp /app/data/duenoted.db /app/data/backup-$(date +%Y%m%d).db

# Copy backup to host
docker cp duenoted:/app/data/backup-$(date +%Y%m%d).db ./backups/
```

#### PostgreSQL Backup

```bash
# Backup PostgreSQL
docker-compose exec postgres pg_dump -U duenoted duenoted > backup-$(date +%Y%m%d).sql

# Restore PostgreSQL
docker-compose exec -T postgres psql -U duenoted duenoted < backup-20240101.sql
```

#### MySQL Backup

```bash
# Backup MySQL
docker-compose exec mysql mysqldump -u duenoted -p duenoted > backup-$(date +%Y%m%d).sql

# Restore MySQL
docker-compose exec -T mysql mysql -u duenoted -p duenoted < backup-20240101.sql
```

## Troubleshooting

### Container Won't Start

```bash
# Check logs
docker-compose logs app

# Check health status
docker-compose ps

# Rebuild without cache
docker-compose build --no-cache
docker-compose up -d
```

### Database Connection Issues

```bash
# Verify database is running
docker-compose ps postgres
docker-compose ps mysql

# Check database logs
docker-compose logs postgres
docker-compose logs mysql

# Test connection from app container
docker-compose exec app sh
# Inside container:
ping postgres
ping mysql
```

### Migration Errors

```bash
# Reset and re-run migrations
docker-compose exec app sh
npm run db:reset
```

### Port Conflicts

If port 3000 is already in use:

```bash
# Change app port in .env
APP_PORT=3001

# Or map different port in docker-compose.yml
ports:
  - "3001:3000"
```

## Multi-Database Setup

For development/testing with all databases:

```bash
# Start all databases
docker-compose --profile multi up -d

# This starts:
# - app (connected to SQLite)
# - postgres
# - mysql
# - cron
```

Then you can test different databases by changing `DB_TYPE` in `.env` and restarting the app container:

```bash
# Switch to PostgreSQL
sed -i 's/DB_TYPE=sqlite/DB_TYPE=postgresql/' .env
docker-compose restart app

# Switch to MySQL
sed -i 's/DB_TYPE=postgresql/DB_TYPE=mysql/' .env
docker-compose restart app
```

## Monitoring

### View Resource Usage

```bash
# Stats for all containers
docker stats

# Stats for specific container
docker stats duenoted
```

### Logs Aggregation

```bash
# Follow all logs
docker-compose logs -f

# View last 100 lines
docker-compose logs --tail=100

# View logs since specific time
docker-compose logs --since 2024-01-01T00:00:00
```

## Updating the Application

```bash
# Pull latest changes
git pull

# Rebuild and restart
docker-compose up -d --build

# Or rebuild specific service
docker-compose up -d --build app
```
