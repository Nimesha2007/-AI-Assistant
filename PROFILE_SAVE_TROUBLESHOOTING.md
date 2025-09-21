# Profile Save Issue Troubleshooting Guide

## Problem
Profile changes (display name, profile picture) are not saving properly.

## Debugging Steps

### Step 1: Check Browser Console
1. **Open Developer Tools** (F12)
2. **Go to Console tab**
3. **Try to update your profile**
4. **Look for error messages** in the console

### Step 2: Check Server Logs
1. **Open your terminal** where the server is running
2. **Try to update your profile**
3. **Look for debug messages** in the server console

### Step 3: Verify Database Schema
Make sure your Supabase database has the `profile` table with correct structure:

```sql
-- Check if profile table exists and has correct structure
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'profile' 
AND table_schema = 'public';
```

Expected columns:
- `id` (primary key)
- `user_id` (foreign key to users table)
- `display_name` (text, nullable)
- `profile_picture_url` (text, nullable)
- `created_at` (timestamp)
- `updated_at` (timestamp)

### Step 4: Test Database Connection
Run this query in Supabase SQL Editor to test:

```sql
-- Test profile table access
SELECT * FROM public.profile LIMIT 5;
```

### Step 5: Check Row Level Security (RLS)
If RLS is enabled, it might be blocking updates:

```sql
-- Check RLS status
SELECT schemaname, tablename, rowsecurity 
FROM pg_tables 
WHERE tablename = 'profile';

-- If RLS is enabled, disable it for testing
ALTER TABLE public.profile DISABLE ROW LEVEL SECURITY;
```

## Common Issues and Solutions

### Issue 1: Profile Table Doesn't Exist
**Solution**: Create the profile table:

```sql
-- Create profile table
CREATE TABLE IF NOT EXISTS public.profile (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    display_name TEXT,
    profile_picture_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create unique index
CREATE UNIQUE INDEX IF NOT EXISTS idx_profile_user_id ON public.profile(user_id);

-- Create update trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_profile_updated_at 
    BEFORE UPDATE ON public.profile 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();
```

### Issue 2: RLS Policies Blocking Updates
**Solution**: Disable RLS or create proper policies:

```sql
-- Option 1: Disable RLS (simpler)
ALTER TABLE public.profile DISABLE ROW LEVEL SECURITY;

-- Option 2: Create proper RLS policies
ALTER TABLE public.profile ENABLE ROW LEVEL SECURITY;

-- Create policy for users to manage their own profiles
CREATE POLICY "Users can manage their own profile" ON public.profile
    FOR ALL USING (user_id = auth.uid()::integer);
```

### Issue 3: Authentication Token Issues
**Solution**: Check if the user is properly authenticated:

1. **Check localStorage** for `authToken`
2. **Verify token** is not expired
3. **Check server logs** for authentication errors

### Issue 4: Form Data Issues
**Solution**: Check if form data is being sent correctly:

1. **Check Network tab** in Developer Tools
2. **Look at the request payload**
3. **Verify FormData** is being constructed properly

## Testing the Fix

### Test 1: Update Display Name
1. **Open profile modal**
2. **Change display name**
3. **Click Save**
4. **Check console** for success/error messages
5. **Refresh page** and verify changes persist

### Test 2: Update Profile Picture
1. **Open profile modal**
2. **Upload new picture**
3. **Click Save**
4. **Check console** for success/error messages
5. **Refresh page** and verify picture persists

### Test 3: Remove Profile Picture
1. **Open profile modal**
2. **Click Remove button**
3. **Click Save**
4. **Check console** for success/error messages
5. **Refresh page** and verify picture is removed

## Expected Debug Output

### Successful Update (Server Console):
```
Profile update request: { userId: 123, display_name: 'John Doe', remove_picture: undefined, hasProfilePicture: false }
Profile data to save: { display_name: 'John Doe' }
Profile check result: { existingProfile: { id: 1 }, checkError: null }
Updating existing profile...
Profile update result: { data: { display_name: 'John Doe', profile_picture_url: null }, error: null }
```

### Successful Update (Browser Console):
```
Profile update attempt: { displayName: 'John Doe', selectedProfilePicture: null, currentUser: {...} }
Sending profile update request...
Profile update response: { response: true, data: { message: 'Profile updated successfully', user: {...} } }
```

## If Still Not Working

1. **Check Supabase Dashboard** → **Logs** for any database errors
2. **Verify environment variables** are correct
3. **Test with a simple profile update** (just display name)
4. **Check if other endpoints** (like chat) are working
5. **Try creating a new user account** and test profile updates

## Quick Fix Commands

Run these in Supabase SQL Editor if you're having issues:

```sql
-- Reset profile table (WARNING: This will delete all profile data)
DROP TABLE IF EXISTS public.profile CASCADE;

-- Recreate profile table
CREATE TABLE public.profile (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    display_name TEXT,
    profile_picture_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create unique index
CREATE UNIQUE INDEX idx_profile_user_id ON public.profile(user_id);

-- Disable RLS
ALTER TABLE public.profile DISABLE ROW LEVEL SECURITY;
```
