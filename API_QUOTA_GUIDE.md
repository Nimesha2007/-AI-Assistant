# 🔑 Google Gemini API Quota Guide

## Current Issue
You've hit the **50 requests per day** limit on the free tier.

## 🚀 Quick Solutions

### Option 1: Use API Mode (Immediate)
```bash
npm run api
```
- ✅ Clean API server
- ✅ Real AI responses
- ✅ Image analysis works
- ✅ No demo responses

### Option 2: Get New API Key (5 minutes)
1. Go to [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Create a new project
3. Generate new API key
4. Update `.env` file:
   ```env
   GEMINI_API_KEY=your_new_api_key_here
   ```

### Option 3: Wait 24 Hours (Free)
- Quota resets daily
- No cost
- Just wait

### Option 4: Use Simple Mode
1. Use `npm run simple`
2. Basic server with in-memory storage
3. Perfect for development

## 🛠️ Server Options

| Server File | Command | API Key Required | Features | Best For |
|-------------|---------|------------------|----------|----------|
| `server-api.js` | `npm run api` | ✅ Yes | Clean API + Images | Production |
| `server-simple.js` | `npm run simple` | ✅ Yes | Basic + Images | Development |
| `server.js` | `npm start` | ✅ Yes | Full Supabase | Enterprise |

## 📊 Quota Information

### Free Tier Limits
- **Requests**: 50 per day
- **Tokens**: 32,000 per day
- **Cost**: Free

### Free Tier Benefits
- **50 requests per day** per API key
- **Multiple API keys** allowed
- **No cost** for development and testing

## 🔧 Error Handling Added

I've improved error handling to show user-friendly messages:
- ✅ Quota exceeded → Helpful message
- ✅ Invalid API key → Clear instructions
- ✅ Network errors → Retry suggestions

## 🎯 Recommended Next Steps

1. **Immediate**: Use `npm run api` for clean API server
2. **Short-term**: Get new free API key for development
3. **Long-term**: Create multiple free API keys for extended usage
