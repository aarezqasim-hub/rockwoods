# Deployment Guide

## Prerequisites

- Node.js 18+ installed
- PostgreSQL database
- npm or yarn package manager

## Setup Instructions

### 1. Install Dependencies
```bash
npm install
```

### 2. Environment Configuration
Copy `.env.example` to `.env` and fill in your values:
```bash
cp .env.example .env
```

Required environment variables:
- `DATABASE_URL` - PostgreSQL connection string
- `DIRECT_URL` - Direct PostgreSQL connection (for migrations)
- Add any other service keys (Supabase, Auth, etc.)

### 3. Database Setup
```bash
# Generate Prisma client
npx prisma generate

# Run migrations
npx prisma migrate deploy

# (Optional) Seed initial data
npx prisma db seed
```

### 4. Build Application
```bash
npm run build
```

### 5. Start Production Server
```bash
npm start
```

The application will be available at `http://localhost:3000`

---

## Performance Specifications

✅ **Concurrent Users:** 2,500+ (reads), 1,000+ (writes)
✅ **Daily Active Users:** 50,000+
✅ **Response Time:** 20-25ms average
✅ **Database Pool:** 48 connections configured

See `tests/load/README.md` for detailed load testing results.

---

## Troubleshooting

**Database Connection Issues:**
- Verify DATABASE_URL is correct
- Check firewall allows connections
- Ensure database pool size matches your plan

**Build Errors:**
- Clear `.next` folder: `rm -rf .next`
- Delete `node_modules` and reinstall
- Check Node.js version compatibility

---

## Support

For technical issues, refer to:
- `/tests/load/` - Performance testing documentation
- `/prisma/schema.prisma` - Database schema
- Next.js documentation: https://nextjs.org/docs
