const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const axios = require('axios'); // For Hugging Face API integration
const OpenAI = require('openai');
const path = require('path');

// Load environment variables (from BACKEND/.env if present, otherwise system env)
require('dotenv').config({ path: path.join(__dirname, '.env') });
require('dotenv').config();

// Import routes and models
const User = require('./models/User');
const contactRoutes = require('./routes/contact');
const profileRoutes = require('./routes/profile_route');

// Initialize Express app
const app = express();
const PORT = process.env.PORT || 3001;

// Trust reverse proxy (needed for Render / HTTPS cookies)
if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

// Middleware
app.use(express.json());

// CORS Configuration
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:3000',
  process.env.FRONTEND_URL,
].filter(Boolean);

const corsOptions = {
  origin: (origin, callback) => {
    // Allow non-browser requests or matching origins
    if (
      !origin ||
      allowedOrigins.includes(origin) ||
      process.env.NODE_ENV !== 'production' ||
      origin.includes('localhost') ||
      origin.includes('127.0.0.1') ||
      origin.endsWith('.onrender.com') ||
      origin.endsWith('.vercel.app') ||
      origin.endsWith('.netlify.app')
    ) {
      callback(null, true);
    } else {
      callback(null, true); // Fallback to allow connection in cloud
    }
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  credentials: true,
};
app.use(cors(corsOptions));

// Session Configuration
app.use(
  session({
    secret: process.env.SESSION_SECRET || 'your_generated_secret_key',
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      maxAge: 1000 * 60 * 60 * 24 * 7, // 7 days
    },
  })
);

// Basic health route
app.get('/', (req, res) => {
  res.send('SkillForge backend is running');
});

// Session check — returns the logged-in user from the session (if any)
app.get('/api/me', (req, res) => {
  if (req.session && req.session.user) {
    return res.json({ user: req.session.user });
  }
  res.status(401).json({ msg: 'Not authenticated' });
});

// Logout route
app.post('/api/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ msg: 'Logout failed' });
    }
    res.clearCookie('connect.sid');
    res.json({ msg: 'Logged out successfully' });
  });
});

// MongoDB Connection
const MONGO_URI = process.env.MONGO_URI || process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/EDI';

const connectWithRetry = () => {
  mongoose
    .connect(MONGO_URI)
    .then(() => console.log('MongoDB connected successfully'))
    .catch((err) => {
      console.error('MongoDB connection error:', err.message || err);
      setTimeout(connectWithRetry, 5000); // Retry connection after 5 seconds
    });
};
connectWithRetry();


// User Registration Route
app.post('/api/register', async (req, res) => {
  try {
    const { name, email, mobile, password } = req.body;
    const userExists = await User.findOne({ email });

    if (userExists) {
      return res.status(400).json({ msg: 'User already exists' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = new User({
      name,
      email,
      mobile,
      password: hashedPassword,
    });

    await newUser.save();

    // Return user data so the frontend can auto-login after registration
    const userPayload = {
      id: newUser._id,
      name: newUser.name,
      email: newUser.email,
    };

    // Also set the session so the user is logged in immediately
    req.session.user = userPayload;

    res.status(201).json({ msg: 'User registered successfully', user: userPayload });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ msg: 'Server error', error: err.message });
  }
});

// User Login Route
app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(400).json({ msg: 'User not found' });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(400).json({ msg: 'Invalid credentials' });
    }

    req.session.user = {
      id: user._id,
      name: user.name,
      email: user.email,
    };

    res.json({ msg: 'Login successful', user: req.session.user });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ msg: 'Server error' });
  }
});

// Hugging Face Course Categorization Route
const HUGGING_FACE_API_URL = 'https://api-inference.huggingface.co/models/facebook/bart-large-mnli';
const HUGGING_FACE_API_TOKEN = process.env.HUGGING_FACE_API_TOKEN;

app.post('/categorize', async (req, res) => {
  const { content } = req.body;

  if (!content) {
    return res.status(400).json({ error: 'Content is required' });
  }

  try {
    const headers = {
      Authorization: `Bearer ${HUGGING_FACE_API_TOKEN}`,
      'Content-Type': 'application/json',
      'Accept': 'application/json', 
    };

    const response = await axios.post(
      HUGGING_FACE_API_URL,
      {
        inputs: content,
        parameters: { candidate_labels: ['Basic', 'Intermediate', 'Advanced'] },
      },
      { headers }
    );

    const { labels, scores } = response.data;

    if (labels && labels.length > 0) {
      const category = labels[0];
      const keywords = []; // Placeholder for keyword extraction logic
      return res.json({ keywords, category });
    } else {
      return res.status(500).json({ error: 'No labels found in the response' });
    }
  } catch (error) {
    console.error('Error processing the content:', error);

    if (error.response) {
      console.error('Response data:', error.response.data);
      console.error('Response status:', error.response.status);
    }

    res.status(500).json({ error: 'An error occurred while processing the content' });
  }
});

// Comprehensive course database with skills mapping
const courseDatabase = [
  { name: 'Python for Data Science', skills: ['python', 'data science', 'data analysis'], level: 'Intermediate', duration: '8 weeks' },
  { name: 'Data Science with Python', skills: ['python', 'data', 'analytics', 'pandas', 'numpy'], level: 'Intermediate', duration: '10 weeks' },
  { name: 'Machine Learning Basics', skills: ['machine learning', 'ml', 'algorithms', 'python'], level: 'Intermediate', duration: '12 weeks' },
  { name: 'Deep Learning Specialization', skills: ['deep learning', 'neural networks', 'ai', 'tensorflow'], level: 'Advanced', duration: '16 weeks' },
  { name: 'React for Beginners', skills: ['react', 'frontend', 'javascript', 'web'], level: 'Beginner', duration: '6 weeks' },
  { name: 'Advanced React', skills: ['react', 'hooks', 'state management', 'frontend'], level: 'Advanced', duration: '8 weeks' },
  { name: 'Web Development Bootcamp', skills: ['html', 'css', 'javascript', 'web', 'frontend', 'ui'], level: 'Beginner', duration: '12 weeks' },
  { name: 'Full Stack Development', skills: ['nodejs', 'express', 'backend', 'frontend', 'database', 'api'], level: 'Advanced', duration: '16 weeks' },
  { name: 'Node.js Crash Course', skills: ['nodejs', 'express', 'backend', 'server', 'api'], level: 'Beginner', duration: '6 weeks' },
  { name: 'Advanced JavaScript', skills: ['javascript', 'async', 'promises', 'callbacks', 'es6'], level: 'Advanced', duration: '8 weeks' },
  { name: 'CSS Mastery', skills: ['css', 'frontend', 'ui', 'responsive design'], level: 'Intermediate', duration: '6 weeks' },
  { name: 'Database Design & SQL', skills: ['sql', 'database', 'mongodb', 'mysql', 'backend'], level: 'Intermediate', duration: '8 weeks' },
  { name: 'Cloud Computing with AWS', skills: ['aws', 'cloud', 'devops', 'deployment'], level: 'Advanced', duration: '10 weeks' },
  { name: 'AI & NLP Fundamentals', skills: ['ai', 'nlp', 'chatbots', 'llm', 'transformers'], level: 'Advanced', duration: '12 weeks' },
  { name: 'Mobile Development with React Native', skills: ['react native', 'mobile', 'app development'], level: 'Intermediate', duration: '10 weeks' },
];

// Function to extract skills from questions using whole-word boundaries
const extractSkillsFromQuestion = (question) => {
  const skillKeywords = [
    'python', 'javascript', 'react', 'nodejs', 'node', 'express', 'backend', 'frontend',
    'data science', 'machine learning', 'ml', 'deep learning', 'ai', 'artificial intelligence',
    'web development', 'html', 'css', 'ui', 'ux', 'sql', 'database', 'mongodb',
    'api', 'rest', 'graphql', 'devops', 'aws', 'cloud', 'nlp', 'chatbot',
    'app development', 'mobile', 'android', 'ios', 'flutter', 'data analysis',
    'pandas', 'numpy', 'tensorflow', 'pytorch', 'async', 'promises'
  ];

  return skillKeywords.filter((skill) => {
    const escaped = skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`\\b${escaped}\\b`, 'i').test(question);
  });
};

// Function to get relevant courses as full metadata objects for Chatbot cards
const getRelevantCourses = (question, count = 3) => {
  const extractedSkills = extractSkillsFromQuestion(question);

  if (extractedSkills.length === 0) {
    return [];
  }

  const scoredCourses = courseDatabase
    .map((course) => {
      const matchingSkills = course.skills.filter((skill) => extractedSkills.includes(skill));
      return {
        name: course.name,
        level: course.level,
        duration: course.duration,
        score: matchingSkills.length,
      };
    })
    .filter((c) => c.score > 0)
    .sort((a, b) => b.score - a.score);

  return scoredCourses.slice(0, count).map(({ name, level, duration }) => ({
    name,
    level,
    duration,
  }));
};

const buildSkillForgeSystemPrompt = (userInterests = []) => {
  const interestsLine = Array.isArray(userInterests) && userInterests.length > 0
    ? `\nThe student's current interests: ${userInterests.join(', ')}.`
    : '';

  return `You are SkillForge AI Assistant, an intelligent, knowledgeable, and friendly AI tutor and career mentor (similar in helpfulness, clarity, and depth to ChatGPT and Gemini).

Guidelines for your responses:
1. Answer any question directly, thoroughly, and accurately — whether it is a technical/coding question (with clean explanations, examples, or code snippets), a career/roadmap question, or a general greeting.
2. Do NOT give generic pre-written filler responses. Tailor every answer specifically to what the user asked.
3. Use clear, readable formatting: short paragraphs, bullet points, numbered steps, bold key terms, and fenced code blocks when explaining code.
4. Keep conversation context in mind when answering follow-up questions.
5. When relevant to learning or skill building, naturally suggest matching SkillForge pathways from our catalog:
   - Python for Data Science, Data Science with Python, Machine Learning Basics, Deep Learning Specialization
   - React for Beginners, Advanced React, Web Development Bootcamp, Full Stack Development
   - Node.js Crash Course, Advanced JavaScript, CSS Mastery, Database Design & SQL
   - Cloud Computing with AWS, AI & NLP Fundamentals, Mobile Development with React Native${interestsLine}`;
};

const callGeminiProvider = async (apiKey, systemPrompt, history, question) => {
  const contents = [];
  if (Array.isArray(history)) {
    for (const msg of history.slice(-10)) {
      if (!msg?.text) continue;
      contents.push({
        role: msg.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: String(msg.text) }],
      });
    }
  }
  contents.push({ role: 'user', parts: [{ text: question }] });

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
  const response = await axios.post(
    url,
    {
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents,
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 1200,
      },
    },
    { headers: { 'Content-Type': 'application/json' }, timeout: 25000 }
  );

  const parts = response.data?.candidates?.[0]?.content?.parts || [];
  const answer = parts.map((p) => p.text || '').join('').trim();
  if (!answer) {
    throw new Error('Gemini returned an empty response');
  }
  return { answer, source: 'gemini' };
};

const callOpenAICompatibleProvider = async ({ apiKey, baseURL, model, source, systemPrompt, history, question }) => {
  const client = new OpenAI({ apiKey, ...(baseURL ? { baseURL } : {}) });
  const messages = [{ role: 'system', content: systemPrompt }];

  if (Array.isArray(history)) {
    for (const msg of history.slice(-10)) {
      if (!msg?.text) continue;
      messages.push({
        role: msg.role === 'assistant' ? 'assistant' : 'user',
        content: String(msg.text),
      });
    }
  }
  messages.push({ role: 'user', content: question });

  const response = await client.chat.completions.create({
    model,
    messages,
    max_tokens: 1200,
    temperature: 0.7,
  });

  const answer = response?.choices?.[0]?.message?.content?.trim();
  if (!answer) {
    throw new Error(`${source} returned an empty response`);
  }
  return { answer, source };
};

app.post('/api/chat', async (req, res) => {
  const { question, history = [], userInterests = [] } = req.body;

  if (!question || !String(question).trim()) {
    return res.status(400).json({ error: 'Question is required' });
  }

  const trimmedQuestion = String(question).trim();
  const systemPrompt = buildSkillForgeSystemPrompt(userInterests);
  const courses = getRelevantCourses(trimmedQuestion, 3);

  const geminiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  const openAIKey = process.env.OPENAI_API_KEY;
  const groqKey = process.env.GROQ_API_KEY;

  const providerErrors = [];

  if (geminiKey && !geminiKey.includes('YOUR_')) {
    try {
      const result = await callGeminiProvider(geminiKey, systemPrompt, history, trimmedQuestion);
      return res.json({ ...result, courses });
    } catch (error) {
      const msg = error.response?.data?.error?.message || error.message;
      console.error('Gemini chat error:', msg);
      providerErrors.push(`Gemini: ${msg}`);
    }
  }

  if (openAIKey && !openAIKey.includes('YOUR_')) {
    try {
      const result = await callOpenAICompatibleProvider({
        apiKey: openAIKey,
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        source: 'openai',
        systemPrompt,
        history,
        question: trimmedQuestion,
      });
      return res.json({ ...result, courses });
    } catch (error) {
      console.error('OpenAI chat error:', error.message);
      providerErrors.push(`OpenAI: ${error.message}`);
    }
  }

  if (groqKey && !groqKey.includes('YOUR_')) {
    try {
      const result = await callOpenAICompatibleProvider({
        apiKey: groqKey,
        baseURL: 'https://api.groq.com/openai/v1',
        model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
        source: 'groq',
        systemPrompt,
        history,
        question: trimmedQuestion,
      });
      return res.json({ ...result, courses });
    } catch (error) {
      console.error('Groq chat error:', error.message);
      providerErrors.push(`Groq: ${error.message}`);
    }
  }

  const errorDetail =
    providerErrors.length > 0
      ? `Live AI unavailable (${providerErrors.join(' | ')}). Please add a valid GEMINI_API_KEY or OpenAI credits in BACKEND/.env.`
      : 'No AI API key configured. Please add GEMINI_API_KEY, OPENAI_API_KEY, or GROQ_API_KEY in BACKEND/.env.';

  return res.status(503).json({
    error: errorDetail,
    courses,
  });
});

app.use('/api/contactus', contactRoutes);
app.use('/api/profile', profileRoutes);

// New endpoint to get personalized course recommendations
app.post('/api/recommendations', async (req, res) => {
  try {
    const { interests = [], skillLevel = 'Beginner', count = 5 } = req.body;
    
    let recommendedCourses = courseDatabase;
    
    // Filter by skill level if specified
    if (skillLevel && skillLevel !== 'All') {
      recommendedCourses = recommendedCourses.filter(course => 
        course.level === skillLevel || 
        (skillLevel === 'Beginner' && course.level === 'Beginner') ||
        (skillLevel === 'Intermediate' && (course.level === 'Beginner' || course.level === 'Intermediate')) ||
        (skillLevel === 'Advanced' && course.level === 'Advanced')
      );
    }
    
    // Score courses based on interests
    if (interests.length > 0) {
      const interestLower = interests.map(i => i.toLowerCase());
      recommendedCourses = recommendedCourses.map(course => {
        const matchScore = course.skills.filter(skill => 
          interestLower.some(interest => skill.includes(interest) || interest.includes(skill))
        ).length;
        return { ...course, matchScore };
      }).sort((a, b) => b.matchScore - a.matchScore);
    } else {
      recommendedCourses = recommendedCourses.slice(0, count);
    }
    
    res.json({ 
      courses: recommendedCourses.slice(0, count),
      total: recommendedCourses.length 
    });
  } catch (error) {
    console.error('Recommendations error:', error);
    res.status(500).json({ error: 'Failed to get recommendations', message: error.message });
  }
});

// Endpoint to get all available courses
app.get('/api/courses', (req, res) => {
  try {
    res.json({ courses: courseDatabase });
  } catch (error) {
    console.error('Courses error:', error);
    res.status(500).json({ error: 'Failed to get courses' });
  }
});

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
