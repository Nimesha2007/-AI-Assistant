const fs = require('fs');
const path = require('path');

console.log('🔧 AI Assistant Setup Helper\n');

// Check if .env already exists
if (fs.existsSync('.env')) {
    console.log('✅ .env file already exists');
    process.exit(0);
}

// Create .env file
const envContent = `# Google Gemini API Key
GEMINI_API_KEY=your_gemini_api_key_here

# Supabase Configuration
SUPABASE_URL=your_supabase_url_here
SUPABASE_ANON_KEY=your_supabase_anon_key_here

# JWT Secret (use a strong secret in production)
JWT_SECRET=your_jwt_secret_here

# Server Port
PORT=3000`;

try {
    fs.writeFileSync('.env', envContent);
    console.log('✅ Created .env file');
    console.log('\n📝 Next steps:');
    console.log('1. Get your Google Gemini API key from: https://makersuite.google.com/app/apikey');
    console.log('2. Create a Supabase project at: https://supabase.com');
    console.log('3. Run the SQL commands from supabase-schema.sql in your Supabase SQL editor');
    console.log('4. Update the .env file with your actual API keys');
    console.log('5. Run: npm start');
} catch (error) {
    console.error('❌ Error creating .env file:', error.message);
    console.log('\n📝 Manual setup:');
    console.log('Create a .env file with the following content:');
    console.log(envContent);
}
