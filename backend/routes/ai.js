import express from 'express';
import User from '../models/User.js';
import { verifyToken } from '../middleware/auth.js';
import { generateEmbedding, cosineSimilarity, calculateHeuristicSimilarity } from '../services/ai-engine.js';
import { localDbUsers } from './auth.js';
import mongoose from 'mongoose';

const router = express.Router();

// GET /api/ai/recommendations - Fetch ranked semantic recommendations (Guarded)
router.get('/recommendations', verifyToken, async (req, res) => {
  const activeUserId = req.user.id;
  const dbState = mongoose.connection.readyState;

  try {
    let activeUser = null;
    let allUsersList = [];

    // 1. Fetch profiles
    if (dbState === 1) {
      activeUser = await User.findById(activeUserId);
      allUsersList = await User.find({ _id: { $ne: activeUserId } });
    } else {
      activeUser = localDbUsers.find(u => u._id === activeUserId);
      allUsersList = localDbUsers.filter(u => u._id !== activeUserId);
    }

    if (!activeUser) {
      return res.status(404).json({ error: 'Active user profile not found.' });
    }

    // Initialize map grids if missing
    if (!activeUser.skillsTeachEmbeddings) activeUser.skillsTeachEmbeddings = new Map();
    if (!activeUser.skillsLearnEmbeddings) activeUser.skillsLearnEmbeddings = new Map();

    // 2. Ensure active user has all skill embeddings cached
    let activeUserUpdated = false;
    
    for (const skill of activeUser.skillsTeach) {
      if (!activeUser.skillsTeachEmbeddings.has(skill)) {
        console.log(`[AI Recs] Generating teach embedding for skill: "${skill}"`);
        const vector = await generateEmbedding(skill);
        activeUser.skillsTeachEmbeddings.set(skill, vector);
        activeUserUpdated = true;
      }
    }

    for (const skill of activeUser.skillsLearn) {
      if (!activeUser.skillsLearnEmbeddings.has(skill)) {
        console.log(`[AI Recs] Generating learn embedding for skill: "${skill}"`);
        const vector = await generateEmbedding(skill);
        activeUser.skillsLearnEmbeddings.set(skill, vector);
        activeUserUpdated = true;
      }
    }

    // Save active user back to DB if vectors were generated
    if (activeUserUpdated && dbState === 1) {
      await activeUser.save();
    }

    // 3. Ensure target users have all skill embeddings cached
    for (const otherUser of allUsersList) {
      if (!otherUser.skillsTeachEmbeddings) otherUser.skillsTeachEmbeddings = new Map();
      if (!otherUser.skillsLearnEmbeddings) otherUser.skillsLearnEmbeddings = new Map();
      
      let otherUserUpdated = false;
      
      for (const skill of otherUser.skillsTeach) {
        if (!otherUser.skillsTeachEmbeddings.has(skill)) {
          const vector = await generateEmbedding(skill);
          otherUser.skillsTeachEmbeddings.set(skill, vector);
          otherUserUpdated = true;
        }
      }

      for (const skill of otherUser.skillsLearn) {
        if (!otherUser.skillsLearnEmbeddings.has(skill)) {
          const vector = await generateEmbedding(skill);
          otherUser.skillsLearnEmbeddings.set(skill, vector);
          otherUserUpdated = true;
        }
      }

      if (otherUserUpdated && dbState === 1) {
        await otherUser.save();
      }
    }

    // 4. SEMANTIC RECOMMENDATIONS COMPUTATION
    const recommendedMentors = [];
    const recommendedLearners = [];

    // Compare active user with all other users
    allUsersList.forEach(otherUser => {
      // --- MENTOR MATCHING: Who can teach what active user wants to learn? ---
      let bestMentorScore = 0;
      let matchingMentorTeach = '';
      let matchingMentorLearn = '';

      activeUser.skillsLearn.forEach(learnSkill => {
        const learnVector = activeUser.skillsLearnEmbeddings.get(learnSkill);
        
        otherUser.skillsTeach.forEach(teachSkill => {
          const teachVector = otherUser.skillsTeachEmbeddings.get(teachSkill);
          
          let score = 0;
          if (learnVector && teachVector) {
            score = cosineSimilarity(learnVector, teachVector);
          } else {
            score = calculateHeuristicSimilarity(learnSkill, teachSkill);
          }

          if (score > bestMentorScore) {
            bestMentorScore = score;
            matchingMentorTeach = teachSkill;
            matchingMentorLearn = learnSkill;
          }
        });
      });

      // --- LEARNER MATCHING: Who wants to learn what active user can teach? ---
      let bestLearnerScore = 0;
      let matchingLearnerTeach = '';
      let matchingLearnerLearn = '';

      activeUser.skillsTeach.forEach(teachSkill => {
        const teachVector = activeUser.skillsTeachEmbeddings.get(teachSkill);
        
        otherUser.skillsLearn.forEach(learnSkill => {
          const learnVector = otherUser.skillsLearnEmbeddings.get(learnSkill);
          
          let score = 0;
          if (teachVector && learnVector) {
            score = cosineSimilarity(teachVector, learnVector);
          } else {
            score = calculateHeuristicSimilarity(teachSkill, learnSkill);
          }

          if (score > bestLearnerScore) {
            bestLearnerScore = score;
            matchingLearnerTeach = teachSkill;
            matchingLearnerLearn = learnSkill;
          }
        });
      });

      // Convert score to 0-100 format
      const mentorPercent = Math.round(bestMentorScore * 100);
      const learnerPercent = Math.round(bestLearnerScore * 100);

      // Only qualify if score is meaningful (> 15%)
      if (mentorPercent > 15) {
        recommendedMentors.push({
          userId: otherUser._id,
          name: otherUser.name,
          profilePhoto: otherUser.profilePhoto,
          bio: otherUser.bio,
          rating: otherUser.rating,
          skillsTeach: otherUser.skillsTeach,
          skillsLearn: otherUser.skillsLearn,
          score: mentorPercent,
          matchingSkill: matchingMentorTeach,
          learningGoal: matchingMentorLearn,
          explanation: `Recommended because your learning goal "${matchingMentorLearn}" is highly related to mentor skill "${matchingMentorTeach}" (${mentorPercent}% semantic similarity).`
        });
      }

      if (learnerPercent > 15) {
        recommendedLearners.push({
          userId: otherUser._id,
          name: otherUser.name,
          profilePhoto: otherUser.profilePhoto,
          bio: otherUser.bio,
          rating: otherUser.rating,
          skillsTeach: otherUser.skillsTeach,
          skillsLearn: otherUser.skillsLearn,
          score: learnerPercent,
          matchingSkill: matchingLearnerLearn,
          teachingSkill: matchingLearnerTeach,
          explanation: `Recommended because your offered skill "${matchingLearnerTeach}" matches their learning target "${matchingLearnerLearn}" (${learnerPercent}% semantic similarity).`
        });
      }
    });

    // 5. SORT DESCENDING AND SELECT TOP 5
    const topMentors = recommendedMentors.sort((a, b) => b.score - a.score).slice(0, 5);
    const topLearners = recommendedLearners.sort((a, b) => b.score - a.score).slice(0, 5);

    res.json({
      mentors: topMentors,
      learners: topLearners
    });

  } catch (error) {
    console.error('Semantic Recommendation API Error:', error);
    res.status(500).json({ error: 'Failed to compute semantic matches recommendations.' });
  }
});

export default router;
