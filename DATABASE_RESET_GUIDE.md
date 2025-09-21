# Database Reset and Recreation Guide

## Overview
This guide will help you completely reset your Supabase database and create a fresh database with the latest schema that includes the separate profile table structure.

## ⚠️ Important Warning
**This process will DELETE ALL EXISTING DATA!** Make sure to backup any important data before proceeding.

## Current Database Analysis

### Current Tables Structure:
1. **users** - Authentication data (id, email, password, timestamps)
2. **profile** - User profile data (display_name, profile_picture_url) 
3. **chat_history** - AI chat conversation logs
4. **Indexes** - Performance optimization indexes
5. **RLS Policies** - Row Level Security policies
6. **Triggers** - Automatic timestamp updates

## Step-by-Step Reset Process

### Step 1: Access Supabase Dashboard
1. Go to your Supabase project dashboard
2. Navigate to **SQL Editor** in the left sidebar
3. Click **New Query**

### Step 2: Run the Reset Script
1. Copy the entire contents of `reset-database.sql`
2. Paste it into the SQL Editor
3. Click **Run** to execute the script

### Step 3: Verify the Reset
The script includes verification queries that will show:
- ✅ Tables created successfully
- ✅ Indexes created
- ✅ RLS enabled
- ✅ Policies configured

## What the Reset Script Does

### 1. **Complete Cleanup**
```sql
-- Drops all existing tables and functions
DROP TABLE IF EXISTS chat_history CASCADE;
DROP TABLE IF EXISTS profile CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP FUNCTION IF EXISTS update_updated_at_column() CASCADE;
```

### 2. **Fresh Schema Creation**
```sql
-- Creates clean tables with latest structure
CREATE TABLE users (...);
CREATE TABLE profile (...);
CREATE TABLE chat_history (...);
```

### 3. **Performance Optimization**
```sql
-- Creates all necessary indexes
CREATE INDEX idx_chat_history_user_id ON chat_history(user_id);
CREATE INDEX idx_profile_user_id ON profile(user_id);
```

### 4. **Security Configuration**
```sql
-- Enables RLS and creates all policies
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
-- ... all security policies
```

### 5. **Automation Setup**
```sql
-- Creates triggers for automatic timestamp updates
CREATE TRIGGER update_users_updated_at ...
CREATE TRIGGER update_profile_updated_at ...
```

## Expected Results

After running the reset script, you should see:

### Tables Created:
- `users` - Clean authentication table
- `profile` - Dedicated profile data table
- `chat_history` - AI chat logs table

### Verification Output:
```
table_name  | table_type
------------|-----------
chat_history| BASE TABLE
profile     | BASE TABLE
users       | BASE TABLE
```

### Indexes Created:
```
indexname                    | tablename
-----------------------------|----------
idx_chat_history_created_at  | chat_history
idx_chat_history_user_id     | chat_history
idx_profile_user_id          | profile
```

### RLS Status:
```
tablename    | rowsecurity
-------------|------------
chat_history | t
profile      | t
users        | t
```

## Post-Reset Testing

### 1. **Test User Registration**
```bash
curl -X POST http://localhost:3000/api/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"testpass123"}'
```

### 2. **Test User Login**
```bash
curl -X POST http://localhost:3000/api/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"testpass123"}'
```

### 3. **Test Profile Creation**
```bash
curl -X PUT http://localhost:3000/api/profile \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"display_name":"Test User"}'
```

### 4. **Verify Database Structure**
Run this query in Supabase SQL Editor:
```sql
SELECT 
    u.id,
    u.email,
    u.created_at as user_created,
    p.display_name,
    p.profile_picture_url,
    p.created_at as profile_created
FROM users u
LEFT JOIN profile p ON u.id = p.user_id
ORDER BY u.created_at DESC;
```

## Troubleshooting

### Common Issues:

1. **Foreign Key Constraint Errors**
   - The script drops tables in the correct order
   - If you get errors, run the DROP statements individually

2. **RLS Policy Errors**
   - Make sure you're running as the database owner
   - Check that auth.uid() function is available

3. **Permission Errors**
   - Ensure you have sufficient database privileges
   - Run as the database owner or superuser

### Manual Cleanup (if needed):
```sql
-- If the script fails, manually clean up:
DROP TABLE IF EXISTS chat_history CASCADE;
DROP TABLE IF EXISTS profile CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP FUNCTION IF EXISTS update_updated_at_column() CASCADE;
```

## Benefits of Fresh Database

### 1. **Clean Structure**
- No legacy data or schema conflicts
- Optimized table relationships
- Proper indexing from the start

### 2. **Latest Features**
- Separate profile table structure
- Enhanced security policies
- Improved performance indexes

### 3. **No Migration Issues**
- No need to migrate existing data
- No compatibility concerns
- Fresh start with best practices

## Next Steps

After successful database reset:

1. **Update Environment Variables** (if needed)
2. **Test the Application** thoroughly
3. **Create Test Users** to verify functionality
4. **Monitor Performance** with the new structure
5. **Document Any Issues** for future reference

## Backup Recommendations

Before running the reset:

1. **Export Important Data** (if any):
   ```sql
   -- Export users
   COPY users TO '/tmp/users_backup.csv' WITH CSV HEADER;
   
   -- Export profiles
   COPY profile TO '/tmp/profile_backup.csv' WITH CSV HEADER;
   
   -- Export chat history
   COPY chat_history TO '/tmp/chat_history_backup.csv' WITH CSV HEADER;
   ```

2. **Document Current Schema**:
   ```sql
   -- Get current table structure
   \d+ users
   \d+ profile
   \d+ chat_history
   ```

3. **Save Configuration**:
   - Note any custom RLS policies
   - Document any custom functions
   - Save environment variable values

## Success Confirmation

You'll know the reset was successful when:
- ✅ All verification queries return expected results
- ✅ Application starts without database errors
- ✅ User registration/login works
- ✅ Profile management functions properly
- ✅ Chat functionality operates normally

The database is now ready for production use with the latest optimized schema!
