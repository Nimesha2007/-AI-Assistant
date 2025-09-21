-- Add image_data column to chat_history table
-- Run this in your Supabase SQL Editor

-- Add the image_data column to store base64 encoded images
ALTER TABLE public.chat_history 
ADD COLUMN IF NOT EXISTS image_data TEXT;

-- Add a comment to explain the column
COMMENT ON COLUMN public.chat_history.image_data IS 'Base64 encoded image data for chat messages with images';

-- Optional: Add an index for better performance when querying images
CREATE INDEX IF NOT EXISTS idx_chat_history_image_data 
ON public.chat_history (user_id, has_image) 
WHERE image_data IS NOT NULL;
