import express from 'express';
import User from '../models/User.js';
import { verifyToken } from '../middleware/auth.js';
import { localDbUsers } from './auth.js';
import mongoose from 'mongoose';

const router = express.Router();

// GET /api/users - Fetch community directory
router.get('/', async (req, res) => {
  const { search, teachSkill, learnSkill } = req.query;
  const dbState = mongoose.connection.readyState;

  try {
    if (dbState === 1) {
      // ONLINE MongoDB Retrieval
      let query = {};
      
      if (search && typeof search === 'string') {
        const searchRegex = new RegExp(search.trim(), 'i');
        query.$or = [
          { name: searchRegex },
          { bio: searchRegex },
          { skillsTeach: { $in: [searchRegex] } },
          { skillsLearn: { $in: [searchRegex] } }
        ];
      }

      if (teachSkill && typeof teachSkill === 'string') {
        query.skillsTeach = { $in: [new RegExp(teachSkill.trim(), 'i')] };
      }

      if (learnSkill && typeof learnSkill === 'string') {
        query.skillsLearn = { $in: [new RegExp(learnSkill.trim(), 'i')] };
      }

      const users = await User.find(query).select('-password').sort({ createdAt: -1 });
      return res.json(users);

    } else {
      // OFFLINE In-Memory Retrieval
      let filtered = [...localDbUsers];

      if (search && typeof search === 'string') {
        const term = search.toLowerCase().trim();
        filtered = filtered.filter(u => 
          u.name.toLowerCase().includes(term) || 
          u.bio.toLowerCase().includes(term) ||
          u.skillsTeach.some(s => s.toLowerCase().includes(term)) ||
          u.skillsLearn.some(s => s.toLowerCase().includes(term))
        );
      }

      if (teachSkill && typeof teachSkill === 'string') {
        const skill = teachSkill.toLowerCase().trim();
        filtered = filtered.filter(u => 
          u.skillsTeach.some(s => s.toLowerCase().includes(skill))
        );
      }

      if (learnSkill && typeof learnSkill === 'string') {
        const skill = learnSkill.toLowerCase().trim();
        filtered = filtered.filter(u => 
          u.skillsLearn.some(s => s.toLowerCase().includes(skill))
        );
      }

      const cleanUsers = filtered.map(u => {
        const c = { ...u };
        delete c.password;
        return c;
      });

      return res.json(cleanUsers);
    }
  } catch (error) {
    console.error('Fetch users error:', error);
    res.status(500).json({ error: 'Failed to retrieve directory listings.' });
  }
});

// GET /api/users/me - Get current user profile (Guarded)
router.get('/me', verifyToken, async (req, res) => {
  const dbState = mongoose.connection.readyState;

  try {
    if (dbState === 1) {
      const user = await User.findById(req.user.id).select('-password');
      if (!user) return res.status(404).json({ error: 'Profile not found.' });
      return res.json(user);
    } else {
      const user = localDbUsers.find(u => u._id === req.user.id);
      if (!user) return res.status(404).json({ error: 'Profile not found in memory.' });
      
      const cleanUser = { ...user };
      delete cleanUser.password;
      return res.json(cleanUser);
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to retrieve current profile.' });
  }
});

// PUT /api/users/me - Update profile fields (Guarded)
router.put('/me', verifyToken, async (req, res) => {
  const { name, bio, skillsTeach, skillsLearn, profilePhoto } = req.body;
  const dbState = mongoose.connection.readyState;

  if (name !== undefined && (typeof name !== 'string' || !name.trim())) {
    return res.status(400).json({ error: 'Invalid name provided.' });
  }

  try {
    if (dbState === 1) {
      const user = await User.findById(req.user.id);
      if (!user) return res.status(404).json({ error: 'Profile not found.' });

      if (name) user.name = name.trim();
      if (bio !== undefined) user.bio = bio.trim();
      if (skillsTeach) user.skillsTeach = skillsTeach.map(s => s.trim()).filter(Boolean);
      if (skillsLearn) user.skillsLearn = skillsLearn.map(s => s.trim()).filter(Boolean);
      if (profilePhoto) user.profilePhoto = profilePhoto.trim();

      await user.save();
      const updated = user.toObject();
      delete updated.password;
      return res.json({ message: 'Profile updated in MongoDB!', user: updated });

    } else {
      const userIdx = localDbUsers.findIndex(u => u._id === req.user.id);
      if (userIdx === -1) return res.status(404).json({ error: 'Profile not found in memory.' });

      const user = localDbUsers[userIdx];
      if (name) user.name = name.trim();
      if (bio !== undefined) user.bio = bio.trim();
      if (skillsTeach) user.skillsTeach = skillsTeach.map(s => s.trim()).filter(Boolean);
      if (skillsLearn) user.skillsLearn = skillsLearn.map(s => s.trim()).filter(Boolean);
      if (profilePhoto) user.profilePhoto = profilePhoto.trim();

      localDbUsers[userIdx] = user;
      const cleanUser = { ...user };
      delete cleanUser.password;
      return res.json({ message: 'Profile updated in Memory Database!', user: cleanUser });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to update profile.' });
  }
});

// DELETE /api/users/me - Delete account permanently (Guarded)
router.delete('/me', verifyToken, async (req, res) => {
  const dbState = mongoose.connection.readyState;

  try {
    if (dbState === 1) {
      const user = await User.findByIdAndDelete(req.user.id);
      if (!user) return res.status(404).json({ error: 'Profile not found.' });
      return res.json({ message: 'Account permanently erased from MongoDB.' });
    } else {
      const idx = localDbUsers.findIndex(u => u._id === req.user.id);
      if (idx === -1) return res.status(404).json({ error: 'Profile not found in memory.' });

      localDbUsers.splice(idx, 1);
      return res.json({ message: 'Account permanently erased from Memory Store.' });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to delete account.' });
  }
});

// GET /api/users/:id - Public details
router.get('/:id', async (req, res) => {
  const { id } = req.params;
  const dbState = mongoose.connection.readyState;

  try {
    if (dbState === 1) {
      if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ error: 'Invalid user ID.' });
      const user = await User.findById(id).select('-password');
      if (!user) return res.status(404).json({ error: 'User not found.' });
      return res.json(user);
    } else {
      const user = localDbUsers.find(u => u._id === id);
      if (!user) return res.status(404).json({ error: 'User not found.' });
      
      const cleanUser = { ...user };
      delete cleanUser.password;
      return res.json(cleanUser);
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch public profile.' });
  }
});

export default router;
