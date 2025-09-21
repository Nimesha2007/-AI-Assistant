# Database Update for Image Persistence

## Problem
Images are not showing in chat history after page refresh because the database doesn't have the `image_data` column to store image information.

## Solution
You need to run this SQL in your Supabase SQL Editor to add the image storage capability.

## Step 1: Update Database Schema

Go to your **Supabase Dashboard** → **SQL Editor** and run this:

```sql
-- Add image_data column to chat_history table
ALTER TABLE public.chat_history 
ADD COLUMN IF NOT EXISTS image_data TEXT;

-- Add a comment to explain the column
COMMENT ON COLUMN public.chat_history.image_data IS 'Base64 encoded image data for chat messages with images';

-- Optional: Add an index for better performance when querying images
CREATE INDEX IF NOT EXISTS idx_chat_history_image_data 
ON public.chat_history (user_id, has_image) 
WHERE image_data IS NOT NULL;
```

## Step 2: Verify the Update

After running the SQL, you can verify it worked by running this query:

```sql
-- Check if the column was added
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'chat_history' 
AND table_schema = 'public';
```

You should see `image_data` in the results.

## Step 3: Test the Application

1. **Restart your server**: `npm start`
2. **Send a new image message** in the chat
3. **Refresh the page** - the image should now persist in chat history
4. **Check previous messages** - only new messages will have images, old ones won't

## Important Notes

- **Existing messages**: Messages sent before this update won't have images because the `image_data` column didn't exist
- **New messages**: All messages sent after this update will have persistent images
- **Storage**: Images are stored as base64 strings, which is efficient for small to medium images
- **Performance**: The index helps with faster queries when loading chat history

## Troubleshooting

If images still don't show after the update:

1. **Check browser console** for any JavaScript errors
2. **Verify server logs** for database errors
3. **Test with a new image message** to confirm the update worked
4. **Check Supabase logs** in the dashboard for any SQL errors

## Expected Behavior After Update

✅ **Before**: Images disappear on refresh, only text shows  
✅ **After**: Images persist in chat history, visible after refresh  
✅ **New messages**: All future image messages will be persistent  
✅ **Old messages**: Will remain as text-only (this is expected)
