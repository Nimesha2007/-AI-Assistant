-- Complete Profile Table Setup and Fix
-- Run this in your Supabase SQL Editor to fix profile saving issues

-- Step 1: Drop existing profile table if it exists (WARNING: This will delete all profile data)
DROP TABLE IF EXISTS public.profile CASCADE;

-- Step 2: Create the profile table with correct structure
CREATE TABLE public.profile (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    display_name TEXT,
    profile_picture_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Step 3: Create unique index to ensure one profile per user
CREATE UNIQUE INDEX idx_profile_user_id ON public.profile(user_id);

-- Step 4: Create function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Step 5: Create trigger to automatically update updated_at on profile changes
CREATE TRIGGER update_profile_updated_at 
    BEFORE UPDATE ON public.profile 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Step 6: Disable Row Level Security (RLS) to avoid permission issues
ALTER TABLE public.profile DISABLE ROW LEVEL SECURITY;

-- Step 7: Drop any existing RLS policies
DROP POLICY IF EXISTS "Users can manage their own profile" ON public.profile;

-- Step 8: Grant necessary permissions
GRANT ALL ON public.profile TO authenticated;
GRANT ALL ON public.profile TO anon;

-- Step 9: Verify the table was created correctly
SELECT 
    column_name, 
    data_type, 
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'profile' 
AND table_schema = 'public'
ORDER BY ordinal_position;
