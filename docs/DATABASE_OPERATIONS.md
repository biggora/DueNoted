# Database Operations Quick Reference

## Common Commands

### Initial Setup

```bash
# Fresh installation
npm run db:migrate    # Apply InitialSchema migration
npm run db:seed      # Seed with initial data
npm run db:seed:demo # Seed with demo data (for testing)
```

### Development Workflow

```bash
# Reset everything (drops DB, migrates, seeds)
npm run db:reset

# View entity status
npx mikro-orm cache:generate
npx mikro-orm debug -- schema

# Create a new migration (for incremental changes)
npx mikro-orm migration:create -- --name=your_feature_name
```

### Backup & Recovery

```bash
# Backup
cp data/noteme.db data/noteme.backup.$(date +%Y%m%d_%H%M%S).db

# Recovery
cp data/noteme.backup.YYYYMMDD_HHMMSS.db data/noteme.db
```

## Migration Strategy

### Current Approach (Development)

- Single `InitialSchema.ts` file with complete database schema
- Suitable for apps in active development
- Easy to reset and recreate database

### Future Approach (Production)

When app goes to production:

1. Keep `InitialSchema.ts` for new installations
2. Create incremental migrations for each schema change
3. Never modify existing migrations

## Schema Changes

### Adding a New Field

```bash
# 1. Update entity
# Edit src/entities/YourEntity.ts

# 2. Create migration
npx mikro-orm migration:create -- --name=add_field_to_entity

# 3. Apply migration
npm run db:migrate
```

### Modifying Existing Field

```bash
# 1. Update entity
# Edit src/entities/YourEntity.ts

# 2. Create migration
npx mikro-orm migration:create -- --name=modify_field_type

# 3. Apply migration
npm run db:migrate
```

### Adding New Table

```bash
# 1. Create entity
# Create src/entities/NewEntity.ts

# 2. Update mikro-orm.config.ts
# Add NewEntity to entities array

# 3. Create migration
npx mikro-orm migration:create -- --name=add_new_entity_table

# 4. Apply migration
npm run db:migrate
```

## Troubleshooting

### Migration Errors

```bash
# Check current migration state
npx mikro-orm migration:status

# List pending migrations
npx mikro-orm migration:list

# Force specific migration
npx mikro-orm migration:up -- --to=MigrationName
```

### Database Locked

```bash
# Stop all connections
# Kill any running dev server

# Check for lock files
ls -la data/*.db-shm data/*.db-wal

# Remove lock files (if safe)
rm data/*.db-shm data/*.db-wal
```

### Schema Drift

If entities don't match database:

```bash
# Drop and recreate (DEVELOPMENT ONLY!)
npm run db:reset
```

## Best Practices

### During Development

✅ Use `npm run db:reset` frequently
✅ Keep migrations in sync with entities
✅ Test migrations on clean database
✅ Document schema changes in commit messages

### Before Production

✅ Backup database
✅ Test migrations on staging
✅ Have rollback plan ready
✅ Document breaking changes

### Security

🔒 Never commit database files with real data
🔒 Use environment variables for sensitive configs
🔒 Regular backups of production database
🔒 Audit log important changes

## Database File Locations

| Environment | Path                           |
| ----------- | ------------------------------ |
| Development | `data/noteme.db`               |
| Test        | `data/noteme_test.db`          |
| Production  | Set via `DATABASE_URL` env var |

## Additional Tools

### Database Browser

Use SQLite browser tools:

- [DB Browser for SQLite](https://sqlitebrowser.org/)
- [SQLite Extension for VS Code](https://marketplace.visualstudio.com/items?itemName=alexcvzz.vscode-sqlite)

### Command Line

```bash
# Open SQLite CLI
sqlite3 data/noteme.db

# Useful commands
.tables                    # List tables
.schema                    # Show schema
.schema tablename          # Show specific table
SELECT * FROM tablename;   # Query data
.quit                      # Exit
```
