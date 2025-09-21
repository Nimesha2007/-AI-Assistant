const express = require('express');
const cors = require('cors');
const path = require('path');
const multer = require('multer');
require('dotenv').config();

const { GoogleGenerativeAI } = require('@google/generative-ai');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = process.env.PORT || 3000;

// Configure multer for image uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'), false);
    }
  }
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Initialize Google Gemini
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

// JWT Secret
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

// In-memory storage for API mode
const users = [];
const chatHistory = [];

// Middleware to verify JWT token
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid token' });
    }
    req.user = user;
    next();
  });
};

// Routes
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Register endpoint
app.post('/api/register', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    // Check if user already exists
    const existingUser = users.find(u => u.email === email);
    if (existingUser) {
      return res.status(400).json({ error: 'User already exists' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const user = {
      id: users.length + 1,
      email,
      password: hashedPassword,
      createdAt: new Date()
    };
    users.push(user);

    // Generate JWT token
    const token = jwt.sign(
      { userId: user.id, email: user.email },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({ 
      message: 'User registered successfully',
      token,
      user: { id: user.id, email: user.email }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Login endpoint
app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    // Find user
    const user = users.find(u => u.email === email);
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Generate JWT token
    const token = jwt.sign(
      { userId: user.id, email: user.email },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({ 
      message: 'Login successful',
      token,
      user: { id: user.id, email: user.email }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// AI Chat endpoint
app.post('/api/chat', authenticateToken, upload.single('image'), async (req, res) => {
  try {
    const { message } = req.body;
    const image = req.file;

    if (!message && !image) {
      return res.status(400).json({ error: 'Message or image is required' });
    }

    let prompt = message || 'Please analyze this image and describe what you see.';
    
    // Prepare content for Gemini
    let content;
    if (image) {
      // Convert image to base64
      const imageBase64 = image.buffer.toString('base64');
      const mimeType = image.mimetype;
      
      content = [
        {
          text: prompt
        },
        {
          inlineData: {
            data: imageBase64,
            mimeType: mimeType
          }
        }
      ];
    } else {
      content = prompt;
    }

    // Generate AI response using Gemini
    let aiResponse;
    try {
      const result = await model.generateContent(content);
      const response = await result.response;
      aiResponse = response.text();
    } catch (geminiError) {
      console.error('Gemini API Error:', geminiError);
      
      // Handle quota exceeded error
      if (geminiError.message && geminiError.message.includes('quota')) {
        aiResponse = "I'm sorry, but I've reached my daily request limit (50 requests per day on the free tier). Please try again tomorrow or create a new API key to continue testing.";
      } else if (geminiError.message && geminiError.message.includes('API key')) {
        aiResponse = "I'm sorry, there's an issue with my API configuration. Please check your Google Gemini API key in the environment variables.";
      } else {
        aiResponse = "I'm sorry, I'm having trouble processing your request right now. Please try again in a few moments.";
      }
    }

    // Save chat history
    const chatEntry = {
      id: chatHistory.length + 1,
      user_id: req.user.userId,
      user_message: message || '[Image uploaded]',
      ai_response: aiResponse,
      has_image: !!image,
      created_at: new Date()
    };
    chatHistory.push(chatEntry);

    res.json({ 
      response: aiResponse,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Chat error:', error);
    res.status(500).json({ error: 'Failed to process request' });
  }
});

// Get chat history
app.get('/api/chat/history', authenticateToken, async (req, res) => {
  try {
    const userHistory = chatHistory
      .filter(chat => chat.user_id === req.user.userId)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .slice(0, 50);

    res.json({ history: userHistory });
  } catch (error) {
    console.error('Chat history error:', error);
    res.status(500).json({ error: 'Failed to fetch chat history' });
  }
});

// Verify token endpoint
app.get('/api/verify', authenticateToken, (req, res) => {
  res.json({ 
    valid: true, 
    user: { id: req.user.userId, email: req.user.email }
  });
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    mode: 'API'
  });
});

app.listen(PORT, () => {
  console.log(`🚀 API Server running on port ${PORT}`);
  console.log(`📱 Visit http://localhost:${PORT} to access the AI Assistant`);
  console.log(`🔑 Requires valid Google Gemini API key`);
  console.log(`💾 Using in-memory storage (data will be lost on restart)`);
});
