# AI Assistant Website

A simple AI assistant website powered by Google Gemini, with user authentication via Supabase and a clean, modern interface.

## Features

- 🤖 **AI Chat**: Powered by Google Gemini API
- 🖼️ **Image Analysis**: Upload and analyze images with AI vision
- 🔐 **User Authentication**: Login/Register system with Supabase
- 💾 **Chat History**: Persistent chat history stored in Supabase
- 🎨 **Modern UI**: Clean, responsive design with smooth animations
- 🔒 **Secure**: JWT-based authentication and password hashing

## Tech Stack

- **Backend**: Node.js with Express
- **AI**: Google Gemini API
- **Database**: Supabase (PostgreSQL)
- **Frontend**: Vanilla HTML, CSS, JavaScript
- **Authentication**: JWT tokens with bcrypt password hashing
- **Image Processing**: Multer for file uploads, Gemini Vision for analysis

## Setup Instructions

### 1. Clone and Install Dependencies

```bash
npm install
```

### 2. Choose Your Server Mode

| Server | Command | Description |
|--------|---------|-------------|
| **API Mode** | `npm run api` | Clean API server with Gemini integration |
| **Simple Mode** | `npm run simple` | Basic server with in-memory storage |
| **Full Mode** | `npm start` | Complete server with Supabase integration |

### 3. Set up Google Gemini API

1. Go to [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Create a new API key
3. Copy the API key

### 4. Set up Supabase (Optional - for Full Mode)

1. Go to [Supabase](https://supabase.com) and create a new project
2. Go to Settings > API to get your project URL and anon key
3. Go to SQL Editor and run the commands from `supabase-schema.sql`

### 5. Environment Variables

Create a `.env` file in the root directory:

```env
# Google Gemini API Key
GEMINI_API_KEY=your_gemini_api_key_here

# Supabase Configuration
SUPABASE_URL=your_supabase_url_here
SUPABASE_ANON_KEY=your_supabase_anon_key_here

# JWT Secret (use a strong secret in production)
JWT_SECRET=your_jwt_secret_here

# Server Port
PORT=3000
```

### 6. Run the Application

```bash
# API Mode (Recommended)
npm run api

# Simple Mode
npm run simple

# Full Mode with Supabase
npm start

# Development mode with auto-restart
npm run dev
```

Visit `http://localhost:3000` to access the AI Assistant.

## Project Structure

```
├── public/
│   ├── index.html          # Main HTML file
│   ├── styles.css          # CSS styles
│   └── script.js           # Frontend JavaScript
├── server.js               # Express server
├── package.json            # Dependencies
├── supabase-schema.sql     # Database schema
└── README.md              # This file
```

## API Endpoints

- `POST /api/register` - User registration
- `POST /api/login` - User login
- `POST /api/chat` - Send message to AI (requires auth, supports images)
- `GET /api/chat/history` - Get chat history (requires auth)
- `GET /api/verify` - Verify JWT token

## Image Analysis Features

- Upload PNG, JPG, GIF, WebP, and other image formats
- 10MB file size limit
- Real-time image preview before sending
- AI-powered image description and analysis
- Image display in chat history
- Support for both text + image combinations

## Security Features

- Password hashing with bcrypt
- JWT token authentication
- Row Level Security (RLS) in Supabase
- Input validation and sanitization
- CORS protection

## Customization

### Styling
Edit `public/styles.css` to customize the appearance.

### AI Behavior
Modify the prompt in `server.js` in the chat endpoint to change AI behavior.

### Database
Add new tables or modify existing ones in Supabase, then update the schema file.

## Deployment

### Environment Variables for Production
Make sure to set strong, unique values for:
- `JWT_SECRET`
- `GEMINI_API_KEY`
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`

### Recommended Hosting Platforms
- **Backend**: Railway, Render, Heroku, or Vercel
- **Frontend**: Can be served from the same server or deployed separately

## Troubleshooting

### Common Issues

1. **"Invalid API key" error**: Check your Gemini API key in the `.env` file
2. **Database connection errors**: Verify your Supabase URL and anon key
3. **Authentication issues**: Ensure JWT_SECRET is set and consistent
4. **CORS errors**: Make sure the frontend and backend are on the same domain or configure CORS properly

### Logs
Check the server console for detailed error messages.

## License

MIT License - feel free to use this project for personal or commercial purposes.
