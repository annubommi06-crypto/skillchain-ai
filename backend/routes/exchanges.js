import express from 'express';
import ExchangeRequest from '../models/ExchangeRequest.js';
import User from '../models/User.js';
import { verifyToken } from '../middleware/auth.js';
import { localDbUsers } from './auth.js';
import mongoose from 'mongoose';

const router = express.Router();

// Memory-based database fallback store for Exchanges
export const localDbExchanges = [
  {
    _id: '60c72b2f9b1d8b22a84d2d91',
    senderId: '60c72b2f9b1d8b22a84d2d02', // Alex Chen
    receiverId: '60c72b2f9b1d8b22a84d2d01', // Sarah Jenkins
    teachSkill: 'Python Automation',
    learnSkill: 'UI/UX Design',
    status: 'accepted',
    createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000)
  },
  {
    _id: '60c72b2f9b1d8b22a84d2d92',
    senderId: '60c72b2f9b1d8b22a84d2d03', // Elena Rostova
    receiverId: '60c72b2f9b1d8b22a84d2d02', // Alex Chen
    teachSkill: 'Spanish Speak',
    learnSkill: 'React Web',
    status: 'pending',
    createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000)
  },
  {
    _id: '60c72b2f9b1d8b22a84d2d93',
    senderId: '60c72b2f9b1d8b22a84d2d01', // Sarah Jenkins
    receiverId: '60c72b2f9b1d8b22a84d2d04', // Marcus Sterling
    teachSkill: 'Figma Prototyping',
    learnSkill: 'Financial Modeling',
    status: 'completed',
    createdAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000)
  }
];

// GET /api/exchanges - Retrieve all requests related to the active user (Guarded)
router.get('/', verifyToken, async (req, res) => {
  const userId = req.user.id;
  const dbState = mongoose.connection.readyState;

  try {
    if (dbState === 1) {
      // ONLINE MongoDB Retrieval
      const exchanges = await ExchangeRequest.find({
        $or: [{ senderId: userId }, { receiverId: userId }]
      })
      .populate('senderId', 'name profilePhoto email rating')
      .populate('receiverId', 'name profilePhoto email rating')
      .sort({ createdAt: -1 });

      return res.json(exchanges);

    } else {
      // OFFLINE In-Memory Retrieval
      const filtered = localDbExchanges.filter(ex => 
        ex.senderId === userId || ex.receiverId === userId
      );

      // Perform simulated populated JOIN from localDbUsers
      const populated = filtered.map(ex => {
        const sender = localDbUsers.find(u => u._id === ex.senderId) || {
          _id: ex.senderId,
          name: 'Anonymous Sender',
          profilePhoto: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150&q=80',
          email: 'anon@skillchain.ai',
          rating: 5.0
        };

        const receiver = localDbUsers.find(u => u._id === ex.receiverId) || {
          _id: ex.receiverId,
          name: 'Anonymous Receiver',
          profilePhoto: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150&q=80',
          email: 'anon@skillchain.ai',
          rating: 5.0
        };

        return {
          ...ex,
          senderId: {
            _id: sender._id,
            name: sender.name,
            profilePhoto: sender.profilePhoto,
            email: sender.email,
            rating: sender.rating
          },
          receiverId: {
            _id: receiver._id,
            name: receiver.name,
            profilePhoto: receiver.profilePhoto,
            email: receiver.email,
            rating: receiver.rating
          }
        };
      });

      // Sort by date descending
      const sorted = populated.sort((a, b) => b.createdAt - a.createdAt);
      return res.json(sorted);
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to retrieve barter contracts.' });
  }
});

// POST /api/exchanges - Propose new swap contract (Guarded)
router.post('/', verifyToken, async (req, res) => {
  const { receiverId, teachSkill, learnSkill } = req.body;
  const senderId = req.user.id;
  const dbState = mongoose.connection.readyState;

  if (!receiverId || receiverId === senderId) {
    return res.status(400).json({ error: 'Invalid receiver specified.' });
  }

  if (!teachSkill || !learnSkill) {
    return res.status(400).json({ error: 'Specify skills offered and needed.' });
  }

  try {
    if (dbState === 1) {
      // ONLINE MongoDB Saving
      const receiverExists = await User.findById(receiverId);
      if (!receiverExists) return res.status(404).json({ error: 'Selected profile does not exist.' });

      const newExchange = new ExchangeRequest({
        senderId,
        receiverId,
        teachSkill: teachSkill.trim(),
        learnSkill: learnSkill.trim(),
        status: 'pending'
      });

      await newExchange.save();

      const populated = await ExchangeRequest.findById(newExchange._id)
        .populate('senderId', 'name profilePhoto email rating')
        .populate('receiverId', 'name profilePhoto email rating');

      return res.status(201).json({ message: 'Barter proposal submitted!', exchange: populated });

    } else {
      // OFFLINE In-Memory Saving
      const receiver = localDbUsers.find(u => u._id === receiverId);
      if (!receiver) return res.status(404).json({ error: 'Selected profile does not exist in memory.' });

      const sender = localDbUsers.find(u => u._id === senderId) || {
        _id: senderId,
        name: 'You',
        profilePhoto: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150&q=80',
        email: 'you@skillchain.ai',
        rating: 5.0
      };

      const newEx = {
        _id: new mongoose.Types.ObjectId().toString(),
        senderId: senderId,
        receiverId: receiverId,
        teachSkill: teachSkill.trim(),
        learnSkill: learnSkill.trim(),
        status: 'pending',
        createdAt: new Date()
      };

      localDbExchanges.push(newEx);

      const populatedEx = {
        ...newEx,
        senderId: {
          _id: sender._id,
          name: sender.name,
          profilePhoto: sender.profilePhoto,
          email: sender.email,
          rating: sender.rating
        },
        receiverId: {
          _id: receiver._id,
          name: receiver.name,
          profilePhoto: receiver.profilePhoto,
          email: receiver.email,
          rating: receiver.rating
        }
      };

      return res.status(201).json({ message: 'Barter proposal submitted (Local Fallback Store)!', exchange: populatedEx });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to record barter proposal.' });
  }
});

// PUT /api/exchanges/:id/status - Update contract status (Guarded)
router.put('/:id/status', verifyToken, async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  const userId = req.user.id;
  const dbState = mongoose.connection.readyState;

  const allowed = ['accepted', 'declined', 'completed'];
  if (!status || !allowed.includes(status)) {
    return res.status(400).json({ error: 'Invalid status update request.' });
  }

  try {
    if (dbState === 1) {
      // ONLINE MongoDB Mutation
      const exchange = await ExchangeRequest.findById(id);
      if (!exchange) return res.status(404).json({ error: 'Barter contract not found.' });

      // Guard checks
      if ((status === 'accepted' || status === 'declined') && exchange.receiverId.toString() !== userId) {
        return res.status(403).json({ error: 'Only the receiver can accept or decline.' });
      }

      if (status === 'completed' && exchange.senderId.toString() !== userId && exchange.receiverId.toString() !== userId) {
        return res.status(403).json({ error: 'You are not a party to this contract.' });
      }

      exchange.status = status;
      await exchange.save();

      const populated = await ExchangeRequest.findById(id)
        .populate('senderId', 'name profilePhoto email rating')
        .populate('receiverId', 'name profilePhoto email rating');

      return res.json({ message: `Contract successfully marked as ${status}!`, exchange: populated });

    } else {
      // OFFLINE In-Memory Mutation
      const exIdx = localDbExchanges.findIndex(ex => ex._id === id);
      if (exIdx === -1) return res.status(404).json({ error: 'Barter contract not found in memory.' });

      const ex = localDbExchanges[exIdx];

      // Guard checks
      if ((status === 'accepted' || status === 'declined') && ex.receiverId !== userId) {
        return res.status(403).json({ error: 'Only the receiver can accept or decline.' });
      }

      if (status === 'completed' && ex.senderId !== userId && ex.receiverId !== userId) {
        return res.status(403).json({ error: 'You are not a party to this contract.' });
      }

      ex.status = status;
      localDbExchanges[exIdx] = ex;

      const sender = localDbUsers.find(u => u._id === ex.senderId) || {
        _id: ex.senderId,
        name: 'You',
        profilePhoto: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150&q=80',
        email: 'you@skillchain.ai',
        rating: 5.0
      };

      const receiver = localDbUsers.find(u => u._id === ex.receiverId) || {
        _id: ex.receiverId,
        name: 'Collaborator',
        profilePhoto: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&h=150&q=80',
        email: 'collab@skillchain.ai',
        rating: 5.0
      };

      const populatedEx = {
        ...ex,
        senderId: {
          _id: sender._id,
          name: sender.name,
          profilePhoto: sender.profilePhoto,
          email: sender.email,
          rating: sender.rating
        },
        receiverId: {
          _id: receiver._id,
          name: receiver.name,
          profilePhoto: receiver.profilePhoto,
          email: receiver.email,
          rating: receiver.rating
        }
      };

      return res.json({ message: `Contract successfully marked as ${status} (Memory Fallback)!`, exchange: populatedEx });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to modify contract status.' });
  }
});

export default router;
