// check-models.js
const fs = require('fs');
const path = require('path');

// 1. Read the API Key manually from .env.local
const envPath = path.join(__dirname, '.env.local');
let apiKey = '';

try {
  const envContent = fs.readFileSync(envPath, 'utf8');
  const match = envContent.match(/VITE_GEMINI_API_KEY=(.*)/);
  if (match && match[1]) {
    apiKey = match[1].trim();
  }
} catch (err) {
  console.error("❌ Could not read .env.local");
  process.exit(1);
}

if (!apiKey) {
  console.error("❌ No VITE_GEMINI_API_KEY found in .env.local");
  process.exit(1);
}

console.log(`🔑 Testing Key: ${apiKey.substring(0, 8)}...`);

// 2. Direct fetch to Google's API to list models
async function checkModels() {
  const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;
  
  try {
    const response = await fetch(url);
    const data = await response.json();

    if (data.error) {
      console.error("\n❌ API REJECTED THE KEY:");
      console.error(`   Code: ${data.error.code}`);
      console.error(`   Message: ${data.error.message}`);
      return;
    }

    console.log("\n✅ SUCCESS! Available Models:");
    const models = data.models || [];
    
    // Filter for Gemini models and print them
    const geminiModels = models.filter(m => m.name.includes("gemini"));
    if (geminiModels.length === 0) {
      console.log("   (No 'Gemini' models found. This key might be restricted.)");
    } else {
      geminiModels.forEach(m => console.log(`   - ${m.name.replace('models/', '')}`));
    }

  } catch (error) {
    console.error("❌ Network Error:", error.message);
  }
}

checkModels();