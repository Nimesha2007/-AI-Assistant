# 🚀 Quick Setup Guide

## The Issue
The server is running but you need to configure your API keys. Here's how to fix it:

## Step 1: Create .env file
Create a file named `.env` in the root directory with this content:

```env
# Google Gemini API Key
GEMINI_API_KEY=your_gemini_api_key_here

# Supabase Configuration  
SUPABASE_URL=your_supabase_url_here
SUPABASE_ANON_KEY=your_supabase_anon_key_here

# JWT Secret (use a strong secret in production)
JWT_SECRET=my_super_secret_jwt_key_123

# Server Port
PORT=3000
```

## Step 2: Get Google Gemini API Key
1. Go to https://makersuite.google.com/app/apikey
2. Click "Create API Key"
3. Copy the key and replace `your_gemini_api_key_here` in your .env file

**Note**: The app uses `gemini-1.5-flash` model which is fast and efficient for chat applications.

## Step 3: Set up Supabase
1. Go to https://supabase.com and create a new project
2. Go to Settings > API
3. Copy your Project URL and anon public key
4. Replace the Supabase values in your .env file
5. Go to SQL Editor in Supabase and run the commands from `supabase-schema.sql`

## Step 4: Start the server
```bash
npm start
```

## Step 5: Test
Visit http://localhost:3000 and try to register a new account.

## Quick Test (if you want to skip Supabase for now)
You can temporarily modify the server to work without Supabase by commenting out the Supabase calls, but the full setup is recommended for the complete experience.

## Troubleshooting
- Make sure all API keys are correct
- Ensure Supabase database tables are created
- Check that the .env file is in the root directory
- Restart the server after making changes to .env
