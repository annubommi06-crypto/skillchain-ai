import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import mongoose from 'mongoose';

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'skillchain_super_secret_key';

// Hashed value of 'password123' to seed local offline records immediately
const MOCK_HASHED_PW = '$2a$10$X8LdC4v2L6hG2XfXq7pYIe3aF1aZz/sYmG/8fW8Z9tP4l0F.d1rFq';

// In-Memory Database Fallback Store if MongoDB is disconnected
export const localDbUsers = [
  {
    _id: '60c72b2f9b1d8b22a84d2d01',
    name: 'Sarah Jenkins',
    email: 'sarah.j@skillchain.ai',
    password: MOCK_HASHED_PW,
    profilePhoto: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&h=150&q=80',
    bio: 'Senior UX Designer at a fintech unicorn. Passionate about mentoring, clean interfaces, and organic gardening. Eager to pick up Python skills for automating workflows.',
    skillsTeach: ['UI/UX Design', 'Figma', 'Prototyping', 'User Research'],
    skillsLearn: ['Python', 'Data Analytics', 'Guitar'],
    rating: 4.9,
    createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
  },
  {
    _id: '60c72b2f9b1d8b22a84d2d02',
    name: 'Alex Chen',
    email: 'alex.c@skillchain.ai',
    password: MOCK_HASHED_PW,
    profilePhoto: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&h=150&q=80',
    bio: 'Software Engineer specializing in Python & Machine Learning. Building SaaS apps by day, learning oil painting by night. Let\'s swap code for creativity!',
    skillsTeach: ['Python', 'React', 'Node.js', 'Machine Learning'],
    skillsLearn: ['Oil Painting', 'UI/UX Design', 'Spanish'],
    rating: 4.8,
    createdAt: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000)
  },
  {
    _id: '60c72b2f9b1d8b22a84d2d03',
    name: 'Elena Rostova',
    email: 'elena.r@skillchain.ai',
    password: MOCK_HASHED_PW,
    profilePhoto: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=150&h=150&q=80',
    bio: 'Native Spanish and Russian speaker. Experienced translator and digital marketer. I want to build a React website for my freelance agency.',
    skillsTeach: ['Spanish', 'Russian', 'Copywriting', 'SEO'],
    skillsLearn: ['React', 'CSS Layouts', 'Figma'],
    rating: 4.9,
    createdAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000)
  },
  {
    _id: '60c72b2f9b1d8b22a84d2d04',
    name: 'Marcus Sterling',
    email: 'marcus.s@skillchain.ai',
    password: MOCK_HASHED_PW,
    profilePhoto: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&h=150&q=80',
    bio: 'Finance lead and CPA. Happy to help you with budgeting, business planning, and scaling models. Need to practice my Spanish speaking skills.',
    skillsTeach: ['Financial Modeling', 'Business Strategy', 'Excel Macros'],
    skillsLearn: ['Spanish', 'Public Speaking'],
    rating: 4.7,
    createdAt: new Date(Date.now() - 40 * 24 * 60 * 60 * 1000)
  },
  {
    _id: '60c72b2f9b1d8b22a84d2d05',
    name: 'Chloe Dubois',
    email: 'chloe.d@skillchain.ai',
    password: MOCK_HASHED_PW,
    profilePhoto: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&h=150&q=80',
    bio: 'Professional photographer and acoustic guitarist. Love capturing raw moments and teaching the joy of music. Want to learn Financial Modeling to structure my photography studio.',
    skillsTeach: ['Photography', 'Acoustic Guitar', 'Photo Editing'],
    skillsLearn: ['Financial Modeling', 'SEO', 'French Cooking'],
    rating: 5.0,
    createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000)
  }
];

// Helper: Generate JWT Token
const generateToken = (userId) => {
  return jwt.sign({ id: userId }, JWT_SECRET, { expiresIn: '7d' });
};

// POST /api/auth/signup - Register new account
router.post('/signup', async (req, res) => {
  const { name, email, password, skillsTeach, skillsLearn } = req.body;

  console.log(`[Signup Request] Incoming registration for: ${email} (${name})`);

  // 1. Input validations
  if (!name || typeof name !== 'string' || !name.trim()) {
    console.warn('[Signup Validation Failure] Name field is empty.');
    return res.status(400).json({ error: 'Please enter a valid name.' });
  }

  if (!email || typeof email !== 'string' || !email.includes('@')) {
    console.warn(`[Signup Validation Failure] Invalid email format: "${email}"`);
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }

  if (!password || typeof password !== 'string' || password.length < 6) {
    console.warn('[Signup Validation Failure] Password length check failed.');
    return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
  }

  const dbState = mongoose.connection.readyState;
  console.log(`[Signup Database Check] Mongoose Connection readyState: ${dbState}`);

  const normalizedEmail = email.toLowerCase().trim();

  // Try-catch block for full operations
  try {
    if (dbState === 1) {
      // ONLINE: Full MongoDB Integration
      console.log('[Signup Process] ONLINE Mode: Checking duplicate email in MongoDB...');
      const existingUser = await User.findOne({ email: normalizedEmail });
      if (existingUser) {
        console.warn(`[Signup Conflict] Email "${email}" already exists in MongoDB.`);
        return res.status(400).json({ error: 'This email is already registered.' });
      }

      console.log('[Signup Process] Hashing password...');
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);

      console.log('[Signup Process] Writing User document to MongoDB...');
      const newUser = new User({
        name: name.trim(),
        email: normalizedEmail,
        password: hashedPassword,
        skillsTeach: Array.isArray(skillsTeach) ? skillsTeach : [],
        skillsLearn: Array.isArray(skillsLearn) ? skillsLearn : [],
        profilePhoto: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150&q=80',
        bio: 'New SkillChain barter participant! Ready to exchange knowledge.',
        rating: 5.0
      });

      await newUser.save();
      console.log(`[Signup Success] User created in MongoDB. ID: ${newUser._id}`);

      const token = generateToken(newUser._id);
      const userResponse = newUser.toObject();
      delete userResponse.password;

      return res.status(201).json({
        message: 'Account successfully created!',
        token,
        user: userResponse
      });

    } else {
      // OFFLINE: Elegant In-Memory Database Fallback
      console.log('[Signup Process] OFFLINE Mode: Searching duplicate email in memory store...');
      const existingUser = localDbUsers.find(u => u.email === normalizedEmail);
      if (existingUser) {
        console.warn(`[Signup Conflict] Email "${email}" already exists in memory store.`);
        return res.status(400).json({ error: 'This email is already registered.' });
      }

      console.log('[Signup Process] Hashing password in memory...');
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);

      const newUser = {
        _id: new mongoose.Types.ObjectId().toString(),
        name: name.trim(),
        email: normalizedEmail,
        password: hashedPassword,
        skillsTeach: Array.isArray(skillsTeach) ? skillsTeach : [],
        skillsLearn: Array.isArray(skillsLearn) ? skillsLearn : [],
        profilePhoto: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150&q=80',
        bio: 'New SkillChain barter participant! Ready to exchange knowledge.',
        rating: 5.0,
        createdAt: new Date()
      };

      localDbUsers.push(newUser);
      console.log(`[Signup Success] User created in Memory Database. ID: ${newUser._id}`);

      const token = generateToken(newUser._id);
      const userResponse = { ...newUser };
      delete userResponse.password;

      return res.status(201).json({
        message: 'Account successfully created (Local Fallback Store)!',
        token,
        user: userResponse
      });
    }

  } catch (error) {
    console.error('[Signup Failure] Error block triggered:', error);
    res.status(500).json({
      error: 'Server error encountered during registration.',
      details: error.message
    });
  }
});

// POST /api/auth/login - Authenticate credentials
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Please enter both your email and password.' });
  }

  const dbState = mongoose.connection.readyState;
  const normalizedEmail = email.toLowerCase().trim();

  try {
    if (dbState === 1) {
      // ONLINE MongoDB Login
      const user = await User.findOne({ email: normalizedEmail });
      if (!user) {
        return res.status(401).json({ error: 'Invalid email or password.' });
      }

      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        return res.status(401).json({ error: 'Invalid email or password.' });
      }

      const token = generateToken(user._id);
      const userResponse = user.toObject();
      delete userResponse.password;

      return res.json({
        message: 'Successfully logged in!',
        token,
        user: userResponse
      });

    } else {
      // OFFLINE Memory Database Login
      const user = localDbUsers.find(u => u.email === normalizedEmail);
      if (!user) {
        return res.status(401).json({ error: 'Invalid email or password.' });
      }

      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        return res.status(401).json({ error: 'Invalid email or password.' });
      }

      const token = generateToken(user._id);
      const userResponse = { ...user };
      delete userResponse.password;

      return res.json({
        message: 'Successfully logged in (Local Fallback Store)!',
        token,
        user: userResponse
      });
    }
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Server error during authentication.', details: error.message });
  }
});

// POST /api/auth/forgot-password - Recovery code
router.post('/forgot-password', async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: 'Email is required.' });
  res.json({ message: 'If this email exists in our records, a recovery code has been dispatched.' });
});

export default router;
