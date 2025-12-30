# Database Operations Guide

## Migrations

### Development
```bash
# Create a new migration
cd backend
npx prisma migrate dev --name <migration_name>

# Apply pending migrations
npx prisma migrate dev

# Reset database (caution: drops all data)
npx prisma migrate reset

# View migration status
npx prisma migrate status
```

### Production
```bash
# Apply migrations (does not generate new ones)
npx prisma migrate deploy

# Resolve failed migrations
npx prisma migrate resolve --applied <migration_name>
# or
npx prisma migrate resolve --rolled-back <migration_name>
```

## Rollback Procedures

### Option 1: Prisma Migration Rollback
Prisma doesn't have built-in rollback. Create a new migration that undoes changes:

```bash
# Generate SQL for the rollback
npx prisma migrate diff \
  --from-schema-datamodel ./prisma/schema.prisma \
  --to-schema-datasource ./prisma/schema.prisma \
  --script > rollback.sql

# Review and apply manually
psql -U postgres -d hotelops -f rollback.sql
```

### Option 2: Restore from Backup
See Backup section below.

---

## Backup Procedures

### Automated Daily Backups

```bash
#!/bin/bash
# backup.sh - Run daily via cron

DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR=/backups/postgres
RETENTION_DAYS=30

# Create backup
pg_dump -U postgres -h localhost -d hotelops \
  --format=custom \
  --file="$BACKUP_DIR/hotelops_$DATE.dump"

# Create SQL backup (human readable)
pg_dump -U postgres -h localhost -d hotelops \
  --format=plain \
  --file="$BACKUP_DIR/hotelops_$DATE.sql"

# Compress SQL backup
gzip "$BACKUP_DIR/hotelops_$DATE.sql"

# Clean old backups
find $BACKUP_DIR -name "*.dump" -mtime +$RETENTION_DAYS -delete
find $BACKUP_DIR -name "*.sql.gz" -mtime +$RETENTION_DAYS -delete

echo "Backup completed: hotelops_$DATE"
```

### Cron Configuration
```bash
# Add to crontab (crontab -e)
0 2 * * * /path/to/backup.sh >> /var/log/postgres-backup.log 2>&1
```

### Cloud Backup (AWS S3)
```bash
#!/bin/bash
# backup-s3.sh

DATE=$(date +%Y%m%d_%H%M%S)
S3_BUCKET=s3://your-backup-bucket/hotelops

# Create backup
pg_dump -U postgres -h localhost -d hotelops --format=custom | \
  aws s3 cp - "$S3_BUCKET/hotelops_$DATE.dump"

# Lifecycle policy handles retention in S3
```

---

## Restore Procedures

### Restore from Dump File

```bash
# Stop application to prevent new writes
docker-compose stop backend

# Restore (this drops and recreates the database)
pg_restore -U postgres -h localhost \
  --clean --create \
  --dbname=hotelops \
  /backups/postgres/hotelops_20251207.dump

# Restart application
docker-compose start backend
```

### Restore from SQL File

```bash
# Stop application
docker-compose stop backend

# Drop and recreate database
psql -U postgres -h localhost -c "DROP DATABASE IF EXISTS hotelops;"
psql -U postgres -h localhost -c "CREATE DATABASE hotelops;"

# Restore
gunzip -c /backups/postgres/hotelops_20251207.sql.gz | \
  psql -U postgres -h localhost -d hotelops

# Restart application
docker-compose start backend
```

### Point-in-Time Recovery (PITR)

For production environments, configure WAL archiving:

```postgresql
-- postgresql.conf
wal_level = replica
archive_mode = on
archive_command = 'aws s3 cp %p s3://your-wal-bucket/%f'
```

Restore to specific point:
```bash
pg_restore --target-time="2025-12-07 14:30:00" ...
```

---

## Best Practices

1. **Test Backups Regularly**: Restore to a test environment monthly
2. **Encrypt Backups**: Use GPG or AWS KMS for backup encryption
3. **Document Recovery**: Keep recovery runbook up to date
4. **Monitor Backup Jobs**: Alert on failed backups
5. **Offsite Storage**: Keep at least one copy in a different region
6. **Retention Policy**: 
   - Daily backups: 7 days
   - Weekly backups: 4 weeks
   - Monthly backups: 12 months
