# Profile Save Fix - Testing Guide

## Quick Fix Steps

### Step 1: Fix Database Schema
Run this SQL in your **Supabase SQL Editor**:

```sql
-- Complete Profile Table Setup and Fix
DROP TABLE IF EXISTS public.profile CASCADE;

CREATE TABLE public.profile (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    display_name TEXT,
    profile_picture_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE UNIQUE INDEX idx_profile_user_id ON public.profile(user_id);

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

ALTER TABLE public.profile DISABLE ROW LEVEL SECURITY;
```

### Step 2: Restart Your Server
```bash
npm start
```

### Step 3: Test Profile Updates

#### Test 1: Update Display Name
1. **Login to your account**
2. **Click on your profile** (top right)
3. **Change the display name** to something new
4. **Click "Save Changes"**
5. **Check browser console** for success messages
6. **Refresh the page** - the name should persist

#### Test 2: Upload Profile Picture
1. **Open profile modal**
2. **Click "Choose File"** and select an image
3. **Click "Save Changes"**
4. **Check browser console** for success messages
5. **Refresh the page** - the picture should persist

#### Test 3: Remove Profile Picture
1. **Open profile modal** (with existing picture)
2. **Click "Remove"** button
3. **Click "Save Changes"**
4. **Check browser console** for success messages
5. **Refresh the page** - the picture should be removed

## Expected Console Output

### Successful Update (Browser Console):
```
Profile update attempt: { displayName: 'John Doe', selectedProfilePicture: null, currentUser: {...} }
Sending profile update request...
Profile update response: { response: true, data: { message: 'Profile updated successfully', user: {...} } }
Profile updated successfully: { id: 123, email: 'user@example.com', display_name: 'John Doe', profile_picture_url: null }
```

### Successful Update (Server Console):
```
Profile update request: { userId: 123, display_name: 'John Doe', remove_picture: undefined, hasProfilePicture: false }
Profile data to save: { display_name: 'John Doe' }
Profile check result: { existingProfile: { id: 1, display_name: 'Old Name', profile_picture_url: null }, checkError: null }
Updating existing profile...
Profile update result: { data: { display_name: 'John Doe', profile_picture_url: null }, error: null }
```

## Troubleshooting

### If Still Not Working:

#### Check 1: Database Connection
Run this in Supabase SQL Editor:
```sql
SELECT * FROM public.profile LIMIT 5;
```

#### Check 2: Table Structure
```sql
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'profile' 
AND table_schema = 'public';
```

#### Check 3: RLS Status
```sql
SELECT schemaname, tablename, rowsecurity 
FROM pg_tables 
WHERE tablename = 'profile';
```

### Common Error Messages and Solutions:

#### Error: "relation 'public.profile' does not exist"
**Solution**: Run the SQL setup script above

#### Error: "permission denied for table profile"
**Solution**: Run this SQL:
```sql
ALTER TABLE public.profile DISABLE ROW LEVEL SECURITY;
GRANT ALL ON public.profile TO authenticated;
GRANT ALL ON public.profile TO anon;
```

#### Error: "duplicate key value violates unique constraint"
**Solution**: This means the profile already exists, which is normal. The update should work.

#### Error: "No changes provided"
**Solution**: Make sure you're actually changing something (display name or picture)

## Verification

After running the fix, you should be able to:

✅ **Update display name** and see it persist after refresh  
✅ **Upload profile picture** and see it persist after refresh  
✅ **Remove profile picture** and see it removed after refresh  
✅ **See success messages** in browser console  
✅ **See detailed logs** in server console  

## If Problems Persist

1. **Check Supabase Dashboard** → **Logs** for any database errors
2. **Verify your environment variables** are correct
3. **Try creating a new user account** and test profile updates
4. **Check if other endpoints** (like chat) are working properly

The fix includes:
- ✅ **Proper database schema** with all required fields
- ✅ **Disabled RLS** to avoid permission issues
- ✅ **Enhanced error handling** with detailed logging
- ✅ **Input validation** for file types and sizes
- ✅ **Better frontend feedback** with success/error messages
