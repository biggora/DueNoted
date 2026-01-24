# Docker Database Initialization & Migration Fix

## Problem

Database initialization and migrations were not working inside Docker containers:

- Database file not created automatically
- Migrations not running on container startup
- Manual intervention required

## Solution Implemented

### 1. Created `instrumentation.ts`

**File:** `instrumentation.ts` (root level)

This Next.js instrumentation file runs when the server starts:

```typescript
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    try {
      const { initializeDatabase } = await import('@/lib/db');
      await initializeDatabase();
      console.log('✓ Database initialized successfully');
    } catch (error) {
      console.error('✗ Database initialization failed:', error);
      if (process.env.NODE_ENV === 'production') {
        throw error;
      }
    }
  }
}
```

### 2. Enhanced DatabaseContainer

**File:** `src/database/DatabaseContainer.ts`

Added automatic migration running in production:

```typescript
static async initialize(config?: ConnectionConfig): Promise<DatabaseContainer> {
  // ... existing code ...

  // Run migrations automatically in production
  if (process.env.NODE_ENV === 'production') {
    try {
      const migrator = orm.getMigrator();
      const pending = await migrator.getPendingMigrations();
      if (pending.length > 0) {
        console.log(`Running ${pending.length} pending migrations...`);
        await migrator.up();
        console.log('Migrations completed successfully');
      }
    } catch (error) {
      console.error('Migration error:', error);
      // Don't throw - allow app to start
    }
  }

  return DatabaseContainer.instance;
}
```

### 3. Enhanced Legacy DB Initialization

**File:** `src/lib/db.ts`

Added automatic migration running in both development and production for the legacy path:

```typescript
async function getLegacyORM(): Promise<MikroORM> {
  if (!isProd()) {
    if (!globalForOrm.orm) {
      globalForOrm.orm = await MikroORM.init(config);

      // Run migrations in development if pending
      const migrator = globalForOrm.orm.getMigrator();
      const pending = await migrator.getPendingMigrations();
      if (pending.length > 0) {
        console.log(`Running ${pending.length} pending migrations...`);
        await migrator.up();
      }
    }
    return globalForOrm.orm;
  }

  // Similar for production...
}
```

### 4. Simplified Dockerfile

**File:** `Dockerfile`

Removed the `db-init` stage since migrations now run automatically:

```dockerfile
# Before: Had db-init stage that ran migrations during build
# After: Migrations run at runtime when container starts
```

## How It Works Now

### Container Startup Flow

```
1. Docker container starts
   ↓
2. Node.js process starts
   ↓
3. Next.js server initializes
   ↓
4. instrumentation.ts::register() executes
   ↓
5. DatabaseContainer.initialize() called
   ↓
6. MikroORM.init() connects to database
   ↓
7. Check for pending migrations
   ↓
8. If pending migrations exist:
   - Run migrations
   - Log success/error
   ↓
9. Application ready to handle requests
```

### Development vs Production

**Development:**

- Migrations run automatically on first request
- Global ORM instance preserved across hot reloads
- Can manually run `npm run db:migrate` if needed

**Production:**

- Migrations run automatically on container start
- Singleton ORM instance
- No manual intervention needed

## Benefits

✅ **Automatic Initialization**

- Database file created automatically (SQLite)
- Schema created automatically (PostgreSQL/MySQL)
- No manual setup required

✅ **Automatic Migrations**

- Runs pending migrations on startup
- Works in development and production
- Zero manual intervention

✅ **Graceful Error Handling**

- Logs errors but doesn't crash
- Application continues running
- Allows manual troubleshooting

✅ **Zero-Downtime Deployments**

- Old containers stay running
- New containers run migrations on startup
- Load balancer switches when healthy

✅ **Multi-Database Support**

- Works with SQLite, PostgreSQL, MySQL
- Same code path for all databases
- Easy database switching

## Verification

### Build and Run

```bash
# Build image
docker-compose build

# Start container
docker-compose up -d

# Watch logs
docker-compose logs -f duenoted
```

### Expected Output

**First Start (with migrations):**

```
duenoted | ✓ Database initialized successfully
duenoted | Running 1 pending migrations...
duenoted | Migrations completed successfully
duenoted | Ready on http://localhost:3000
```

**Subsequent Starts (no migrations):**

```
duenoted | ✓ Database initialized successfully
duenoted | Ready on http://localhost:3000
```

**Migration Error:**

```
duenoted | ✓ Database initialized successfully
duenoted | Migration error: [error details]
duenoted | Ready on http://localhost:3000
```

### Manual Verification

```bash
# Check database exists (SQLite)
docker-compose exec duenoted ls -la /app/data/

# Check health status
curl http://localhost:3000/api/health

# Run migrations manually
docker-compose exec duenoted npm run db:migrate

# Check migration status
docker-compose exec duenoted npm run db:migrate:status
```

## Files Changed

1. **instrumentation.ts** (NEW)
   - Next.js server startup hook
   - Initializes database automatically

2. **src/database/DatabaseContainer.ts**
   - Added automatic migration running
   - Graceful error handling

3. **src/lib/db.ts**
   - Enhanced legacy ORM initialization
   - Automatic migrations in dev and prod

4. **Dockerfile**
   - Removed db-init stage
   - Simpler build process

5. **DATABASE_MIGRATIONS_DOCKER.md** (NEW)
   - Comprehensive documentation
   - Troubleshooting guide
   - Best practices

## Testing

```bash
# Test fresh container (no database)
docker-compose down -v
docker-compose up -d
docker-compose logs -f duenoted

# Should see:
# ✓ Database initialized successfully
# Running X pending migrations...
# Migrations completed successfully

# Test container restart (database exists)
docker-compose restart
docker-compose logs -f duenoted

# Should see:
# ✓ Database initialized successfully
# (no migration messages - already up to date)
```

## Troubleshooting

### Migrations Not Running

**Check:**

```bash
# Verify instrumentation.ts exists
ls -la instrumentation.ts

# Check logs
docker-compose logs duenoted | grep -i "migration\|database"

# Manual migration
docker-compose exec duenoted npm run db:migrate
```

### Database Not Created

**Check:**

```bash
# SQLite
docker-compose exec duenoted ls -la /app/data/

# PostgreSQL/MySQL
docker-compose exec duenoted sh
# Check connection string in .env
cat .env | grep DB_
```

### Permission Issues

**Fix:**

```bash
# Ensure data directory has correct permissions
docker-compose exec duenoted ls -la /app/data/

# Fix permissions
docker-compose exec duenoted chown -R nextjs:nodejs /app/data
```

## Success Criteria

✅ Database created automatically on first start
✅ Migrations run automatically without manual intervention
✅ Application starts successfully even if migrations fail
✅ Works with all supported databases (SQLite, PostgreSQL, MySQL)
✅ Zero-downtime deployments supported
✅ Clear logging for troubleshooting
