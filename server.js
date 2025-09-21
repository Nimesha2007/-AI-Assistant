const express = require('express');
const cors = require('cors');
const path = require('path');
const multer = require('multer');
require('dotenv').config();

const { GoogleGenerativeAI } = require('@google/generative-ai');
const { createClient } = require('@supabase/supabase-js');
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

// Initialize Supabase
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

// JWT Secret
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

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

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Insert user into Supabase
    const { data, error } = await supabase
      .from('users')
      .insert([
        { email, password: hashedPassword }
      ])
      .select('id, email');

    if (error) {
      if (error.code === '23505') {
        return res.status(400).json({ error: 'User already exists' });
      }
      throw error;
    }

    // Generate JWT token
    const token = jwt.sign(
      { userId: data[0].id, email: data[0].email },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({ 
      message: 'User registered successfully',
      token,
      user: { 
        id: data[0].id, 
        email: data[0].email,
        display_name: null,
        profile_picture_url: null
      }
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

    // Get user from Supabase
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('id, email, password')
      .eq('email', email)
      .single();

    if (userError || !userData) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, userData.password);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Get profile data
    const { data: profileData, error: profileError } = await supabase
      .from('profile')
      .select('display_name, profile_picture_url')
      .eq('user_id', userData.id)
      .single();

    // Profile might not exist yet
    const profile = profileError && profileError.code === 'PGRST116' ? null : profileData;

    // Generate JWT token
    const token = jwt.sign(
      { userId: userData.id, email: userData.email },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({ 
      message: 'Login successful',
      token,
      user: { 
        id: userData.id, 
        email: userData.email,
        display_name: profile?.display_name || null,
        profile_picture_url: profile?.profile_picture_url || null
      }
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

    // Prepare image data for storage
    let imageData = null;
    if (image) {
      // Convert image to base64 for storage
      const imageBase64 = image.buffer.toString('base64');
      const mimeType = image.mimetype;
      imageData = `data:${mimeType};base64,${imageBase64}`;
    }

    // Get session ID from request headers or generate one
    const sessionId = req.headers['x-session-id'] || `session_${Date.now()}_${req.user.userId}`;
    
    // Save chat history to Supabase
    await supabase
      .from('chat_history')
      .insert([
        {
          user_id: req.user.userId,
          session_id: sessionId,
          user_message: message || '[Image uploaded]',
          ai_response: aiResponse,
          has_image: !!image,
          image_data: imageData,
          created_at: new Date().toISOString()
        }
      ]);

    res.json({ 
      response: aiResponse,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Chat error:', error);
    res.status(500).json({ error: 'Failed to generate AI response' });
  }
});

// Get chat history
app.get('/api/chat/history', authenticateToken, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('chat_history')
      .select('*')
      .eq('user_id', req.user.userId)
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) {
      throw error;
    }

    // Debug: Log the chat history data being sent
    console.log('Sending chat history:', data.map(chat => ({
      id: chat.id,
      has_image: chat.has_image,
      has_image_data: !!chat.image_data,
      message: chat.user_message
    })));

    res.json({ history: data });
  } catch (error) {
    console.error('Chat history error:', error);
    res.status(500).json({ error: 'Failed to fetch chat history' });
  }
});

// Delete specific chat messages by session ID
app.delete('/api/chat/session/:sessionId', authenticateToken, async (req, res) => {
  try {
    const { sessionId } = req.params;
    
    // Delete all chat messages for this session
    const { error } = await supabase
      .from('chat_history')
      .delete()
      .eq('user_id', req.user.userId)
      .eq('session_id', sessionId);

    if (error) {
      throw error;
    }

    console.log(`Deleted chat session ${sessionId} for user ${req.user.userId}`);
    res.json({ message: 'Chat session deleted successfully' });
  } catch (error) {
    console.error('Delete chat session error:', error);
    res.status(500).json({ error: 'Failed to delete chat session' });
  }
});

// Delete all chat history for user
app.delete('/api/chat/history', authenticateToken, async (req, res) => {
  try {
    const { error } = await supabase
      .from('chat_history')
      .delete()
      .eq('user_id', req.user.userId);

    if (error) {
      throw error;
    }

    console.log(`Deleted all chat history for user ${req.user.userId}`);
    res.json({ message: 'All chat history deleted successfully' });
  } catch (error) {
    console.error('Delete all chat history error:', error);
    res.status(500).json({ error: 'Failed to delete chat history' });
  }
});

// Verify token endpoint
app.get('/api/verify', authenticateToken, async (req, res) => {
  try {
    // Get user data with profile information
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('id, email')
      .eq('id', req.user.userId)
      .single();

    if (userError) {
      throw userError;
    }

    // Get profile data
    const { data: profileData, error: profileError } = await supabase
      .from('profile')
      .select('display_name, profile_picture_url')
      .eq('user_id', req.user.userId)
      .single();

    // Profile might not exist yet, so we don't throw error if not found
    const profile = profileError && profileError.code === 'PGRST116' ? null : profileData;

    res.json({ 
      valid: true, 
      user: { 
        id: userData.id, 
        email: userData.email,
        display_name: profile?.display_name || null,
        profile_picture_url: profile?.profile_picture_url || null
      }
    });
  } catch (error) {
    console.error('Token verification error:', error);
    res.status(500).json({ error: 'Failed to verify token' });
  }
});

// Get user profile endpoint
app.get('/api/profile', authenticateToken, async (req, res) => {
  try {
    // Get user data
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('id, email, created_at')
      .eq('id', req.user.userId)
      .single();

    if (userError) {
      throw userError;
    }

    // Get profile data
    const { data: profileData, error: profileError } = await supabase
      .from('profile')
      .select('display_name, profile_picture_url, created_at')
      .eq('user_id', req.user.userId)
      .single();

    // Profile might not exist yet
    const profile = profileError && profileError.code === 'PGRST116' ? null : profileData;

    res.json({ 
      user: {
        id: userData.id,
        email: userData.email,
        display_name: profile?.display_name || null,
        profile_picture_url: profile?.profile_picture_url || null,
        created_at: userData.created_at,
        profile_created_at: profile?.created_at || null
      }
    });
  } catch (error) {
    console.error('Profile fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

// Update user profile endpoint
app.put('/api/profile', authenticateToken, upload.single('profile_picture'), async (req, res) => {
  try {
    const { display_name, remove_picture } = req.body;
    const profilePicture = req.file;
    
    console.log('Profile update request:', {
      userId: req.user.userId,
      display_name,
      remove_picture,
      hasProfilePicture: !!profilePicture
    });
    
    // Validate that we have something to update
    if (display_name === undefined && !profilePicture && remove_picture !== 'true') {
      return res.status(400).json({ error: 'No changes provided' });
    }
    
    let profileData = {};
    
    // Update display name if provided
    if (display_name !== undefined) {
      const trimmedName = display_name.trim();
      
      // Validate display name (no special characters except spaces, hyphens, and apostrophes)
      if (trimmedName && !/^[a-zA-Z0-9\s\-']+$/.test(trimmedName)) {
        return res.status(400).json({ 
          error: 'Display name can only contain letters, numbers, spaces, hyphens, and apostrophes' 
        });
      }
      
      // Check length (max 50 characters)
      if (trimmedName && trimmedName.length > 50) {
        return res.status(400).json({ 
          error: 'Display name must be 50 characters or less' 
        });
      }
      
      profileData.display_name = trimmedName || null;
    }
    
    // Handle profile picture removal
    if (remove_picture === 'true') {
      profileData.profile_picture_url = null;
    }
    // Handle profile picture upload
    else if (profilePicture) {
      // Validate file type
      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
      if (!allowedTypes.includes(profilePicture.mimetype)) {
        return res.status(400).json({ error: 'Invalid file type. Please upload a valid image.' });
      }
      
      // Validate file size (max 5MB)
      if (profilePicture.size > 5 * 1024 * 1024) {
        return res.status(400).json({ error: 'File too large. Please upload an image smaller than 5MB.' });
      }
      
      // Convert image to base64 for storage
      const imageBase64 = profilePicture.buffer.toString('base64');
      const mimeType = profilePicture.mimetype;
      profileData.profile_picture_url = `data:${mimeType};base64,${imageBase64}`;
    }
    
    console.log('Profile data to save:', profileData);
    
    // Check if profile exists
    const { data: existingProfile, error: checkError } = await supabase
      .from('profile')
      .select('id, display_name, profile_picture_url')
      .eq('user_id', req.user.userId)
      .single();

    console.log('Profile check result:', { existingProfile, checkError });

    let profileResult;
    
    if (existingProfile && !checkError) {
      console.log('Updating existing profile...');
      // Update existing profile
      const { data, error } = await supabase
        .from('profile')
        .update(profileData)
        .eq('user_id', req.user.userId)
        .select('display_name, profile_picture_url')
        .single();

      console.log('Profile update result:', { data, error });

      if (error) {
        console.error('Profile update error details:', error);
        throw error;
      }
      profileResult = data;
    } else {
      console.log('Creating new profile...');
      // Create new profile
      const { data, error } = await supabase
        .from('profile')
        .insert([{
          user_id: req.user.userId,
          ...profileData
        }])
        .select('display_name, profile_picture_url')
        .single();

      console.log('Profile create result:', { data, error });

      if (error) {
        console.error('Profile create error details:', error);
        throw error;
      }
      profileResult = data;
    }

    // Get user email for response
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('email')
      .eq('id', req.user.userId)
      .single();

    if (userError) {
      throw userError;
    }

    res.json({ 
      message: 'Profile updated successfully',
      user: {
        id: req.user.userId,
        email: userData.email,
        display_name: profileResult.display_name,
        profile_picture_url: profileResult.profile_picture_url
      }
    });
  } catch (error) {
    console.error('Profile update error:', error);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Visit http://localhost:${PORT} to access the AI Assistant`);
});
