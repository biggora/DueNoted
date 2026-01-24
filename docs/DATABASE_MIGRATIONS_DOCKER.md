# Automatic Database Migrations in Docker

## Overview

DueNoted automatically runs database migrations and default seeding when the application starts, ensuring the database schema and required data are always up-to-date without manual intervention.

## How It Works

### 1. Next.js Instrumentation

The `instrumentation.ts` file runs when the Next.js server starts:

```typescript
export async function register() {
  const { initializeDatabase } = await import('@/lib/db');
  await initializeDatabase();
}
```

### 2. Database Container Initialization

When `DatabaseContainer.initialize()` is called:

1. **Connects to database** using configured connection (SQLite/PostgreSQL/MySQL)
2. **Checks for pending migrations** using MikroORM migrator
3. **Runs migrations automatically** if any are pending
4. **Runs default seeder** to create system categories
5. **Logs the results** to console

### 3. Migration Flow

```
Docker Container Start
        ↓
Next.js Server Starts
        ↓
instrumentation.ts runs register()
        ↓
DatabaseContainer.initialize()
        ↓
MikroORM.init(config)
        ↓
Get pending migrations
        ↓
Any pending? → YES → Run migrations → Log success
        ↓
        NO → Skip migrations
        ↓
Run default seeder (system categories)
        ↓
Application Ready
```

## Container Logs

When migrations run, you'll see:

```
✓ Database initialized successfully
Running 1 pending migrations...
Migrations completed successfully
Default seeder completed successfully
```

Or if no migrations needed:

```
✓ Database initialized successfully
Default seeder completed successfully
```

## Error Handling

### Migration Errors

If migrations fail:

1. **Error is logged** to console with details
2. **Application continues** running (doesn't crash)
3. **Health endpoint returns degraded** status
4. **Manual intervention** may be needed

This ensures:

- Zero-downtime deployments
- Containers aren't killed during migration issues
- Admins can troubleshoot manually

### Example Error Output

```
✗ Database initialization failed: Migration failed
Error: Column "new_column" already exists
```

## Running Migrations Manually

If you need to run migrations manually:

### Inside Container

```bash
# Enter the running container
docker-compose exec duenoted sh

# Run migrations
npm run db:migrate

# Check status
npm run db:migrate:status
```

### From Host

```bash
# Run migrations on running container
docker-compose exec duenoted npm run db:migrate

# Reset database (CAUTION: deletes all data)
docker-compose exec duenoted npm run db:reset
```

## Environment Variables

Control migration behavior with environment variables:

```bash
# Auto-migrate (default: true in production)
NODE_ENV=production

# Skip auto-migration (for debugging)
# Set instrumentation.ts to check this flag
SKIP_AUTO_MIGRATE=true
```

## Best Practices

### 1. Development

- Migrations run automatically on server start
- Check logs for migration status
- Use `npm run db:reset` to clean slate during development

### 2. Production

- **Always backup before deploying**
- Migrations run automatically when new containers start
- Monitor logs for migration errors
- Test migrations in staging first

### 3. Zero-Downtime Deployments

1. **Deploy new container** with new migrations
2. **New container runs migrations** on startup
3. **Healthcheck passes** → Container marked healthy
4. **Load balancer switches** to new container
5. **Old container removed** gracefully

## Troubleshooting

### Migrations Not Running

**Problem:** Database not updated after deployment

**Solution:**

```bash
# Check logs
docker-compose logs duenoted | grep -i migration

# Verify instrumentation.ts exists
ls -la instrumentation.ts

# Manual migration
docker-compose exec duenoted npm run db:migrate
```

### Migration Errors

**Problem:** Migration fails with error

**Solution:**

```bash
# Check specific error
docker-compose logs duenoted

# Enter container
docker-compose exec duenoted sh

# Check migration status
npm run db:migrate:status

# Rollback if needed
npm run db:migrate:down
```

### Database Locked

**Problem:** SQLite database locked during migration

**Solution:**

```bash
# Stop all containers
docker-compose down

# Remove lock file
rm -f data/duenoted.db-wal data/duenoted.db-shm

# Restart
docker-compose up -d
```

## Migration Files

Migrations are stored in `/migrations`:

```
migrations/
├── InitialSchema.ts      # Base schema
└── [timestamp]-[name].ts  # Future migrations
```

## Seeders

### Default Seeder (DatabaseSeeder)

The default seeder runs **automatically** after migrations and creates:

- System categories (required for app functionality)

This is idempotent and safe to run multiple times.

### Demo Data Seeder (DemoDataSeeder)

The demo data seeder creates sample data for development/testing:

- Admin user (email: `admin@example.com`, password: `admin123`)
- 10 sample documents
- 10 sample subscriptions
- 5 sample notifications

**To run manually:**

```bash
# Inside container
docker-compose exec duenoted npm run db:seed:demo

# From host
docker-compose exec duenoted npm run db:seed:demo
```

**Note:** Demo data seeder does NOT run automatically - must be run manually.

## Creating New Migrations

```bash
# Create new migration
npm run db:migrate:create

# This generates: migrations/YYYYMMDDHHMMSS-description.ts
```

The migration will automatically run when:

- Development server restarts
- New Docker container starts
- Production deployment occurs

## Verification

After deployment, verify migrations:

```bash
# Check container logs
docker-compose logs duenoted | grep -i "migration"

# Test health endpoint
curl http://localhost:3000/api/health

# Expected response if healthy:
# {"status":"healthy","timestamp":"..."}

# Enter container and check database
docker-compose exec duenoted sh
npm run db:migrate:status
```

## Benefits

✅ **Zero manual intervention** - Migrations run automatically
✅ **Zero downtime** - Old containers stay running during migrations
✅ **Rollback safe** - Failed migrations don't crash containers
✅ **Multi-database** - Works with SQLite, PostgreSQL, MySQL
✅ **Production ready** - Handles all edge cases gracefully
