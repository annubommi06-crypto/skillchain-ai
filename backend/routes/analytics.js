import express from 'express';
import User from '../models/User.js';
import ExchangeRequest from '../models/ExchangeRequest.js';
import { verifyToken } from '../middleware/auth.js';
import { localDbUsers } from './auth.js';
import { localDbExchanges } from './exchanges.js';
import mongoose from 'mongoose';

const router = express.Router();

// GET /api/analytics - Get Community Analytics, Skill Gap Analysis & AI Insights (Guarded)
router.get('/', verifyToken, async (req, res) => {
  const activeUserId = req.user.id;
  const dbState = mongoose.connection.readyState;

  try {
    let usersList = [];
    let exchangesList = [];

    if (dbState === 1) {
      // ONLINE: Query MERN Database documents
      usersList = await User.find({});
      exchangesList = await ExchangeRequest.find({});
    } else {
      // OFFLINE: Query backend memory database fallbacks
      usersList = [...localDbUsers];
      exchangesList = [...localDbExchanges];
    }

    const totalUsers = usersList.length;
    const activeExchanges = exchangesList.filter(ex => ex.status === 'pending' || ex.status === 'accepted').length;
    const completedExchanges = exchangesList.filter(ex => ex.status === 'completed').length;

    // 1. Calculate Most Offered Skills (skillsTeach)
    const offerCounts = {};
    usersList.forEach(u => {
      if (Array.isArray(u.skillsTeach)) {
        u.skillsTeach.forEach(skill => {
          const sNormalized = skill.trim();
          if (sNormalized) {
            offerCounts[sNormalized] = (offerCounts[sNormalized] || 0) + 1;
          }
        });
      }
    });

    const mostOfferedSkills = Object.entries(offerCounts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    // 2. Calculate Most Requested Skills (skillsLearn)
    const requestCounts = {};
    usersList.forEach(u => {
      if (Array.isArray(u.skillsLearn)) {
        u.skillsLearn.forEach(skill => {
          const sNormalized = skill.trim();
          if (sNormalized) {
            requestCounts[sNormalized] = (requestCounts[sNormalized] || 0) + 1;
          }
        });
      }
    });

    const mostRequestedSkills = Object.entries(requestCounts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    // 3. Compile Skill Supply vs Demand
    const allUniqueSkills = Array.from(new Set([
      ...Object.keys(offerCounts),
      ...Object.keys(requestCounts)
    ])).slice(0, 6); // Grab a representative sample of 6 skills for the bar chart

    const skillSupplyVsDemand = allUniqueSkills.map(skill => ({
      skill,
      supply: offerCounts[skill] || 0,
      demand: requestCounts[skill] || 0
    }));

    // 4. Compile Top Contributors (ranked by successfully completed swaps count)
    const completedContracts = exchangesList.filter(ex => ex.status === 'completed');
    const contributorScores = {};

    completedContracts.forEach(ex => {
      // Extract IDs (handles string fallbacks & Mongoose ObjectIds)
      const senderStr = typeof ex.senderId === 'object' ? ex.senderId._id.toString() : ex.senderId.toString();
      const receiverStr = typeof ex.receiverId === 'object' ? ex.receiverId._id.toString() : ex.receiverId.toString();
      
      contributorScores[senderStr] = (contributorScores[senderStr] || 0) + 1;
      contributorScores[receiverStr] = (contributorScores[receiverStr] || 0) + 1;
    });

    const topContributors = Object.entries(contributorScores)
      .map(([userId, count]) => {
        const profile = usersList.find(u => u._id.toString() === userId);
        return {
          userId,
          count,
          name: profile ? profile.name : 'SkillChain Member',
          profilePhoto: profile ? profile.profilePhoto : 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150&q=80',
          rating: profile ? profile.rating : 5.0
        };
      })
      .sort((a, b) => b.count - a.count)
      .slice(0, 3);

    // 5. Personal Skill Gap Analysis (for current logged-in user)
    const activeUser = usersList.find(u => u._id.toString() === activeUserId);
    let skillGapAnalysis = [];
    
    if (activeUser && Array.isArray(activeUser.skillsLearn)) {
      skillGapAnalysis = activeUser.skillsLearn.map(wantedSkill => {
        const supplyCount = offerCounts[wantedSkill] || 0;
        const demandCount = requestCounts[wantedSkill] || 0;
        
        let recommendation = '';
        let difficulty = 'Medium';
        
        if (supplyCount > 2) {
          recommendation = `High availability! Swapping is easy—propose Figma or Python tools to one of the ${supplyCount} mentors.`;
          difficulty = 'Easy';
        } else if (supplyCount > 0) {
          recommendation = `Only ${supplyCount} mentor teaching this. Propose immediately to secure an active swap.`;
          difficulty = 'Medium';
        } else {
          recommendation = 'Zero mentors teaching this skill right now. Try broadening your description parameters.';
          difficulty = 'High';
        }

        return {
          skill: wantedSkill,
          supplyCount,
          demandCount,
          difficulty,
          recommendation
        };
      });
    }

    // 6. AI Insight Cards
    const aiInsights = [
      {
        id: 1,
        type: 'trend',
        title: 'Trending Skill Alert',
        description: 'Demand for UI/UX Design and Figma increased by 40% in your local cluster this week. If you have design skills, update your offered list to unlock instant trades!',
        priority: 'High'
      },
      {
        id: 2,
        type: 'match',
        title: 'High-Value Swap Recommendation',
        description: 'Sarah Jenkins teaches Figma (which you want to learn) and wants to learn Python (which you offer!). Connect with her on the Marketplace for a 98% matching score.',
        priority: 'Medium'
      },
      {
        id: 3,
        type: 'metric',
        title: 'Community Milestones Met',
        description: `Our network reached ${totalUsers} members exchanging ${completedExchanges} hours. Total money saved by bartering instead of paying: $${completedExchanges * 50}.`,
        priority: 'Low'
      }
    ];

    res.json({
      totalUsers,
      activeExchanges,
      completedExchanges,
      mostOfferedSkills,
      mostRequestedSkills,
      skillSupplyVsDemand,
      topContributors,
      skillGapAnalysis,
      aiInsights
    });

  } catch (error) {
    console.error('Analytics API Error:', error);
    res.status(500).json({ error: 'Failed to aggregate community analytics data.' });
  }
});

export default router;
