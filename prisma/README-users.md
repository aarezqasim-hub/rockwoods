# 🚀 User Creation Guide for Rock Woods Platform

This directory contains scripts to create sample users for testing the mixed subjects test feature.

## 📋 What Gets Created

- **1 Admin User**: admin@gmail.com
- **5 Teacher Users**: Teacher1@gmail.com to Teacher5@gmail.com
- **30 Student Users**: Student1@gmail.com to Student30@gmail.com
- **Password for all users**: `Test@123`

## 🛠️ Method 1: Automated Script (Recommended)

### Prerequisites
1. Ensure your `.env` file has:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`

### Run the Script
```bash
node prisma/create-users.js
```

### What It Does
- ✅ Creates users in Supabase Auth
- ✅ Creates corresponding profile records
- ✅ Handles errors gracefully
- ✅ Provides detailed progress feedback

## 🛠️ Method 2: Manual SQL Execution

### Step 1: Create Users in Supabase Auth Dashboard
1. Go to **Authentication** → **Users** → **Add User**
2. Create each user manually:
   - **Email**: admin@gmail.com
   - **Password**: Test@123
   - **Auto Confirm Email**: ✅ Enabled

3. Copy the generated **User UUID** for each user

### Step 2: Execute SQL Script
1. Go to **Supabase Dashboard** → **SQL Editor**
2. Copy and paste the contents of `prisma/seed-users.sql`
3. Replace all `USER_UUID_FROM_AUTH` placeholders with actual UUIDs
4. Execute the script

## 🛠️ Method 3: Database CLI

```bash
# Execute SQL file directly
psql "your-database-connection-string" -f prisma/seed-users.sql
```

## 🔐 User Roles & Permissions

After creation, users have these roles:

| Role | Email Pattern | Permissions |
|------|---------------|-------------|
| **ADMIN** | admin@gmail.com | Full system access |
| **TEACHER** | Teacher[1-5]@gmail.com | Create tests, grade submissions |
| **STUDENT** | Student[1-30]@gmail.com | Take tests, view results |

## ✅ Verification

After running the script, verify users were created:

```sql
-- Check profiles table
SELECT first_name, last_name, role, created_at
FROM profiles
ORDER BY role, first_name;

-- Count by role
SELECT role, COUNT(*) as count
FROM profiles
GROUP BY role;
```

## 🚨 Troubleshooting

### Common Issues:

1. **"Service role key not found"**
   - Ensure `SUPABASE_SERVICE_ROLE_KEY` is in your `.env` file
   - Get it from: Supabase Dashboard → Settings → API → service_role key

2. **"Permission denied"**
   - Ensure your Supabase project allows the service role to create users
   - Check RLS policies on the profiles table

3. **"User already exists"**
   - Users will be skipped if they already exist (no duplicates)

## 🎯 Next Steps After User Creation

1. **Login as Admin**:
   - Email: admin@gmail.com
   - Password: Test@123
   - Access: Admin dashboard for system management

2. **Login as Teacher**:
   - Email: Teacher1@gmail.com (or any Teacher[1-5]@gmail.com)
   - Password: Test@123
   - Access: Create tests, manage questions, grade submissions

3. **Login as Student**:
   - Email: Student1@gmail.com (or any Student[1-30]@gmail.com)
   - Password: Test@123
   - Access: Take available tests, view results

## 📚 Testing the Mixed Subjects Feature

With these users created, you can test:

1. **Admin**: Create classes, sections, and assignments
2. **Teachers**: Create multi-subject tests with custom marking schemes
3. **Students**: Take tests and see subject-wise performance

## 🔄 Resetting Users (If Needed)

To remove all test users:

```sql
-- Remove all seeded profiles
DELETE FROM profiles
WHERE first_name IN ('System', 'Teacher', 'Student')
   OR last_name IN ('Administrator', 'One', 'Two', 'Three', 'Four', 'Five');

-- Note: This won't remove Supabase Auth users - do that manually in Auth dashboard
```

---

**🎉 Ready to test your mixed subjects testing platform!**