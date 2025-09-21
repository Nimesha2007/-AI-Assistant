# Profile Table Setup Guide

## Overview
The user profile data has been moved to a separate `profile` table for better database design and scalability. This guide explains how to set up and use the new profile system.

## Database Schema

### Users Table
```sql
CREATE TABLE users (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### Profile Table
```sql
CREATE TABLE profile (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    display_name VARCHAR(100),
    profile_picture_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id)
);
```

## Setup Instructions

### 1. For New Installations
Run the complete `supabase-schema.sql` file in your Supabase SQL editor. This will create both tables with proper relationships.

### 2. For Existing Installations
If you already have the old schema with profile fields in the users table:

1. **First, run the migration script:**
   ```sql
   -- Create profile records for existing users
   INSERT INTO profile (user_id, display_name, profile_picture_url)
   SELECT 
       id as user_id,
       display_name,
       profile_picture_url
   FROM users 
   WHERE display_name IS NOT NULL OR profile_picture_url IS NOT NULL
   ON CONFLICT (user_id) DO NOTHING;
   ```

2. **Verify the migration:**
   ```sql
   SELECT 
       u.id,
       u.email,
       p.display_name,
       p.profile_picture_url
   FROM users u
   LEFT JOIN profile p ON u.id = p.user_id;
   ```

3. **Remove old columns (when ready):**
   ```sql
   ALTER TABLE users DROP COLUMN IF EXISTS display_name;
   ALTER TABLE users DROP COLUMN IF EXISTS profile_picture_url;
   ```

## API Endpoints

### Authentication Endpoints
- **POST `/api/register`** - Creates user account (profile is created separately)
- **POST `/api/login`** - Returns user data with profile information
- **GET `/api/verify`** - Verifies token and returns user + profile data

### Profile Management Endpoints
- **GET `/api/profile`** - Get user profile data
- **PUT `/api/profile`** - Update profile (name and/or picture)

## Key Benefits

### 1. **Better Database Design**
- Separation of concerns: authentication vs. profile data
- Easier to extend profile features without affecting user authentication
- Better performance for profile-specific queries

### 2. **Scalability**
- Profile data can be cached separately
- Easier to implement profile-specific features
- Better for future features like profile privacy settings

### 3. **Data Integrity**
- Foreign key constraints ensure data consistency
- Cascade delete removes profile when user is deleted
- Unique constraint prevents duplicate profiles

### 4. **Security**
- Row Level Security (RLS) policies for profile data
- Users can only access their own profile data
- Proper authentication required for all profile operations

## Frontend Integration

The frontend automatically handles the new structure:

1. **Profile Display**: Shows profile picture/initials and display name
2. **Profile Editing**: Modal for updating name and picture
3. **Chat Avatars**: Uses profile pictures in message avatars
4. **Fallback Handling**: Gracefully handles missing profile data

## Data Flow

1. **User Registration**: Creates user record, no profile created yet
2. **First Profile Update**: Creates profile record with user_id
3. **Subsequent Updates**: Updates existing profile record
4. **Profile Display**: Joins user and profile data for display

## Error Handling

The system gracefully handles:
- Missing profile data (shows initials instead of picture)
- Profile creation failures
- Image upload errors
- Network connectivity issues

## Testing

To test the new profile system:

1. **Register a new user** - Should work without profile data
2. **Login** - Should return null profile fields initially
3. **Update profile** - Should create profile record
4. **Login again** - Should return profile data
5. **Update profile again** - Should update existing record

## Troubleshooting

### Common Issues

1. **Profile not showing after update**
   - Check if profile record was created in database
   - Verify user_id matches between users and profile tables

2. **Image upload fails**
   - Check file size (max 5MB)
   - Verify image format (PNG, JPG, etc.)
   - Check server logs for errors

3. **RLS Policy Errors**
   - Ensure user is authenticated
   - Check if RLS policies are properly configured
   - Verify user_id matches authenticated user

### Database Queries for Debugging

```sql
-- Check all users and their profiles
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

-- Check for users without profiles
SELECT u.id, u.email, u.created_at
FROM users u
LEFT JOIN profile p ON u.id = p.user_id
WHERE p.user_id IS NULL;

-- Check profile table
SELECT * FROM profile ORDER BY created_at DESC;
```

## Future Enhancements

The separate profile table enables future features:
- Profile privacy settings
- Multiple profile pictures
- Profile verification badges
- Profile activity history
- Social features (following, etc.)
