import express from 'express';
import User from '../models/User.js';
import { verifyToken } from '../middleware/auth.js';
import { generateEmbedding, cosineSimilarity, calculateHeuristicSimilarity } from '../services/ai-engine.js';
import { localDbUsers } from './auth.js';
import mongoose from 'mongoose';

const router = express.Router();

// GET /api/graph/data - Aggregate Graph Nodes and Edges with Centrality & AI Semantic Match Edges (Guarded)
router.get('/data', verifyToken, async (req, res) => {
  const dbState = mongoose.connection.readyState;

  try {
    let usersList = [];

    if (dbState === 1) {
      // ONLINE: Query MERN database
      usersList = await User.find({}).select('-password');
    } else {
      // OFFLINE: Use local in-memory store
      usersList = [...localDbUsers];
    }

    // 1. Ensure all user embeddings are prepared (helps ensure accurate vector similarity calculations)
    // Map of userId -> skillName -> Vector
    const teachEmbeddingsMap = {};
    const learnEmbeddingsMap = {};

    for (const user of usersList) {
      const uId = user._id.toString();
      teachEmbeddingsMap[uId] = {};
      learnEmbeddingsMap[uId] = {};

      if (dbState === 1) {
        // Pre-initialize embeddings maps if undefined
        if (!user.skillsTeachEmbeddings) user.skillsTeachEmbeddings = new Map();
        if (!user.skillsLearnEmbeddings) user.skillsLearnEmbeddings = new Map();
        
        let updated = false;
        
        for (const skill of user.skillsTeach) {
          const sTrim = skill.trim();
          if (sTrim) {
            if (!user.skillsTeachEmbeddings.has(sTrim)) {
              const vector = await generateEmbedding(sTrim);
              user.skillsTeachEmbeddings.set(sTrim, vector);
              updated = true;
            }
            teachEmbeddingsMap[uId][sTrim] = user.skillsTeachEmbeddings.get(sTrim);
          }
        }

        for (const skill of user.skillsLearn) {
          const sTrim = skill.trim();
          if (sTrim) {
            if (!user.skillsLearnEmbeddings.has(sTrim)) {
              const vector = await generateEmbedding(sTrim);
              user.skillsLearnEmbeddings.set(sTrim, vector);
              updated = true;
            }
            learnEmbeddingsMap[uId][sTrim] = user.skillsLearnEmbeddings.get(sTrim);
          }
        }

        if (updated) {
          await user.save();
        }
      } else {
        // Offline heuristic fallback - generate deterministic vectors
        for (const skill of user.skillsTeach) {
          const sTrim = skill.trim();
          if (sTrim) teachEmbeddingsMap[uId][sTrim] = await generateEmbedding(sTrim);
        }
        for (const skill of user.skillsLearn) {
          const sTrim = skill.trim();
          if (sTrim) learnEmbeddingsMap[uId][sTrim] = await generateEmbedding(sTrim);
        }
      }
    }

    // 2. Gather all unique skill tags
    const skillSet = new Set();
    const skillTeachers = {}; // skillName -> Set of userIds
    const skillLearners = {}; // skillName -> Set of userIds

    usersList.forEach(user => {
      const userId = user._id.toString();

      if (Array.isArray(user.skillsTeach)) {
        user.skillsTeach.forEach(s => {
          const sName = s.trim();
          if (sName) {
            skillSet.add(sName);
            if (!skillTeachers[sName]) skillTeachers[sName] = new Set();
            skillTeachers[sName].add(userId);
          }
        });
      }

      if (Array.isArray(user.skillsLearn)) {
        user.skillsLearn.forEach(s => {
          const sName = s.trim();
          if (sName) {
            skillSet.add(sName);
            if (!skillLearners[sName]) skillLearners[sName] = new Set();
            skillLearners[sName].add(userId);
          }
        });
      }
    });

    const uniqueSkills = Array.from(skillSet);

    // 3. Build Structural Links (Edges)
    const links = [];
    
    usersList.forEach(user => {
      const userId = user._id.toString();
      const userNodeId = `user_${userId}`;

      // Edges: User -> Skill (Can Teach)
      if (Array.isArray(user.skillsTeach)) {
        user.skillsTeach.forEach(s => {
          const sName = s.trim();
          if (sName) {
            links.push({
              id: `${userNodeId}-teach-${sName}`,
              source: userNodeId,
              target: `skill_${sName}`,
              type: 'teach',
              label: 'Can Teach'
            });
          }
        });
      }

      // Edges: Skill -> User (Wants To Learn)
      if (Array.isArray(user.skillsLearn)) {
        user.skillsLearn.forEach(s => {
          const sName = s.trim();
          if (sName) {
            links.push({
              id: `${sName}-learn-${userNodeId}`,
              source: `skill_${sName}`,
              target: userNodeId,
              type: 'learn',
              label: 'Wants to Learn'
            });
          }
        });
      }
    });

    // 4. GENERATE AI MATCH EDGES (Semantic Matches between Users)
    // Compare every user A (who wants to learn) with user B (who teaches a matching skill)
    const aiMatchEdges = [];
    const minMatchThreshold = 0.65; // 65% semantic similarity match

    for (let i = 0; i < usersList.length; i++) {
      const userA = usersList[i];
      const idA = userA._id.toString();

      for (let j = 0; j < usersList.length; j++) {
        if (i === j) continue; // Skip self

        const userB = usersList[j];
        const idB = userB._id.toString();

        let highestMatch = 0;
        let matchedTeachSkill = '';
        let matchedLearnSkill = '';

        // Check if User B (Mentor) can teach what User A (Learner) wants to learn
        for (const learnSkill of userA.skillsLearn) {
          const lVector = learnEmbeddingsMap[idA][learnSkill];

          for (const teachSkill of userB.skillsTeach) {
            const tVector = teachEmbeddingsMap[idB][teachSkill];

            let score = 0;
            if (lVector && tVector) {
              score = cosineSimilarity(lVector, tVector);
            } else {
              score = calculateHeuristicSimilarity(learnSkill, teachSkill);
            }

            if (score > highestMatch) {
              highestMatch = score;
              matchedTeachSkill = teachSkill;
              matchedLearnSkill = learnSkill;
            }
          }
        }

        // If a highly compatible match is found, add an AI match connection
        if (highestMatch >= minMatchThreshold) {
          const scorePercent = Math.round(highestMatch * 100);
          
          // Add directed AI match edge from User B (Mentor) -> User A (Learner)
          aiMatchEdges.push({
            id: `aimatch-${idB}-to-${idA}`,
            source: `user_${idB}`,
            target: `user_${idA}`,
            type: 'aimatch',
            label: `AI Match (${scorePercent}%)`,
            score: scorePercent,
            teachSkill: matchedTeachSkill,
            learnSkill: matchedLearnSkill,
            explanation: `${userB.name} is a high-value match! Their skill "${matchedTeachSkill}" closely aligns with your target goal "${matchedLearnSkill}" (${scorePercent}% semantic match).`
          });
        }
      }
    }

    // Append AI match edges to final links array
    links.push(...aiMatchEdges);

    // 5. HUB SCORE / EIGENVECTOR CENTRALITY CALCULATION
    // Initialize centrality maps for all nodes (Users + Skills)
    const centralityMap = {};
    const neighborsMap = {};
    const nodeIds = [];

    usersList.forEach(user => {
      const id = `user_${user._id.toString()}`;
      centralityMap[id] = 1.0;
      neighborsMap[id] = [];
      nodeIds.push(id);
    });

    uniqueSkills.forEach(skill => {
      const id = `skill_${skill}`;
      centralityMap[id] = 1.0;
      neighborsMap[id] = [];
      nodeIds.push(id);
    });

    // Populate neighbor lists from links (edges)
    links.forEach(link => {
      // Weight AI matches slightly lower so structural layout is dominated by direct teaches/learns
      const weight = link.type === 'aimatch' ? 0.4 : 1.0;
      
      if (neighborsMap[link.source]) {
        neighborsMap[link.source].push({ id: link.target, weight });
      }
      if (neighborsMap[link.target]) {
        neighborsMap[link.target].push({ id: link.source, weight });
      }
    });

    // Run Power Iteration Centrality (4 iterations for solid mathematical distribution)
    const iterations = 4;
    for (let iter = 0; iter < iterations; iter++) {
      const tempScores = {};
      let maxScore = 0;

      nodeIds.forEach(nodeId => {
        let sum = 0.2; // Base contribution/centrality offset
        neighborsMap[nodeId].forEach(neighbor => {
          sum += centralityMap[neighbor.id] * neighbor.weight;
        });
        tempScores[nodeId] = sum;
        if (sum > maxScore) maxScore = sum;
      });

      // Normalize scores
      if (maxScore > 0) {
        nodeIds.forEach(nodeId => {
          centralityMap[nodeId] = tempScores[nodeId] / maxScore;
        });
      }
    }

    // Pre-calculate Degree and Connection Lists for each node
    const degrees = {};
    const connectionsMap = {};

    nodeIds.forEach(id => {
      degrees[id] = 0;
      connectionsMap[id] = [];
    });

    links.forEach(link => {
      degrees[link.source] = (degrees[link.source] || 0) + 1;
      degrees[link.target] = (degrees[link.target] || 0) + 1;

      // Add connection info (source <-> target)
      if (link.type === 'aimatch') {
        const mentorName = usersList.find(u => `user_${u._id.toString()}` === link.source)?.name || 'Member';
        const learnerName = usersList.find(u => `user_${u._id.toString()}` === link.target)?.name || 'Member';

        connectionsMap[link.source].push({
          nodeId: link.target,
          type: 'user',
          label: learnerName,
          relType: `AI Match Target (${link.score}%)`
        });

        connectionsMap[link.target].push({
          nodeId: link.source,
          type: 'user',
          label: mentorName,
          relType: `AI Mentor Match (${link.score}%)`
        });
      } else {
        // Structural links
        connectionsMap[link.source].push({
          nodeId: link.target,
          type: link.target.startsWith('user_') ? 'user' : 'skill',
          label: link.target.startsWith('user_') 
            ? (usersList.find(u => `user_${u._id.toString()}` === link.target)?.name || 'Member')
            : link.target.replace('skill_', ''),
          relType: link.type === 'teach' ? 'teaches' : 'wants to learn'
        });

        connectionsMap[link.target].push({
          nodeId: link.source,
          type: link.source.startsWith('user_') ? 'user' : 'skill',
          label: link.source.startsWith('user_')
            ? (usersList.find(u => `user_${u._id.toString()}` === link.source)?.name || 'Member')
            : link.source.replace('skill_', ''),
          relType: link.type === 'teach' ? 'taught by' : 'learns'
        });
      }
    });

    // Compute Hub / Centrality Scores as neat integers
    const hubScores = {};
    nodeIds.forEach(nodeId => {
      const score = Math.round(centralityMap[nodeId] * 100);
      // Clamp to look beautiful (ensure active nodes have a solid score)
      hubScores[nodeId] = Math.min(100, Math.max(15, score));
    });

    // 6. Calculate Popularity Index
    const popularity = {};

    usersList.forEach(user => {
      const nodeId = `user_${user._id.toString()}`;
      const teachCount = user.skillsTeach?.length || 0;
      const learnCount = user.skillsLearn?.length || 0;
      const rating = user.rating || 5.0;
      const rawScore = (teachCount * 15) + (learnCount * 5) + (rating * 10);
      popularity[nodeId] = Math.min(100, Math.max(10, Math.round(rawScore)));
    });

    uniqueSkills.forEach(skill => {
      const nodeId = `skill_${skill}`;
      const teachersCount = skillTeachers[skill]?.size || 0;
      const learnersCount = skillLearners[skill]?.size || 0;
      const rawScore = (teachersCount * 20) + (learnersCount * 20);
      popularity[nodeId] = Math.min(100, Math.max(10, Math.round(rawScore)));
    });

    // 7. Determine Highlights based on new Centrality / Hub Scores
    // Highlight Most Connected Mentors: Top 3 users by teachersCount
    const rankedMentors = [...usersList]
      .map(u => ({ id: `user_${u._id.toString()}`, teachCount: u.skillsTeach?.length || 0 }))
      .sort((a, b) => b.teachCount - a.teachCount)
      .slice(0, 3)
      .map(item => item.id);

    // Highlight Most Demanded Skills: Top 3 skills by learnersCount
    const rankedDemandedSkills = Object.entries(skillLearners)
      .map(([name, set]) => ({ id: `skill_${name}`, count: set.size }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 3)
      .map(item => item.id);

    // Highlight Community Hubs: Top 3 nodes with highest Eigenvector Centrality / Hub Score
    const rankedHubs = Object.entries(hubScores)
      .map(([nodeId, score]) => ({ id: nodeId, score }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 4)
      .map(item => item.id);

    // 8. Build final Node list
    const nodes = [];

    // Compile User Nodes
    usersList.forEach(user => {
      const nodeId = `user_${user._id.toString()}`;
      
      let highlightType = null;
      if (rankedMentors.includes(nodeId)) {
        highlightType = 'mentor';
      } else if (rankedHubs.includes(nodeId)) {
        highlightType = 'hub';
      }

      nodes.push({
        id: nodeId,
        label: user.name,
        type: 'user',
        profilePhoto: user.profilePhoto,
        bio: user.bio,
        rating: user.rating,
        skillsTeach: user.skillsTeach,
        skillsLearn: user.skillsLearn,
        degree: degrees[nodeId] || 0,
        connections: connectionsMap[nodeId] || [],
        popularity: popularity[nodeId] || 50,
        hubScore: hubScores[nodeId] || 35,
        centrality: parseFloat(centralityMap[nodeId]?.toFixed(3)) || 0.35,
        highlight: highlightType !== null,
        highlightType
      });
    });

    // Compile Skill Nodes
    uniqueSkills.forEach(skill => {
      const nodeId = `skill_${skill}`;
      
      let highlightType = null;
      if (rankedDemandedSkills.includes(nodeId)) {
        highlightType = 'demand';
      } else if (rankedHubs.includes(nodeId) && !rankedDemandedSkills.includes(nodeId)) {
        highlightType = 'hub';
      }

      nodes.push({
        id: nodeId,
        label: skill,
        type: 'skill',
        teachersCount: skillTeachers[skill]?.size || 0,
        learnersCount: skillLearners[skill]?.size || 0,
        degree: degrees[nodeId] || 0,
        connections: connectionsMap[nodeId] || [],
        popularity: popularity[nodeId] || 50,
        hubScore: hubScores[nodeId] || 35,
        centrality: parseFloat(centralityMap[nodeId]?.toFixed(3)) || 0.35,
        highlight: highlightType !== null,
        highlightType
      });
    });

    // 9. Aggregate Highlights Summary for sidebar cards (sorted by new Hub Scores!)
    const highlightSummary = {
      topMentors: usersList
        .map(u => ({
          id: `user_${u._id.toString()}`,
          name: u.name,
          profilePhoto: u.profilePhoto,
          rating: u.rating,
          teachCount: u.skillsTeach?.length || 0,
          bio: u.bio
        }))
        .sort((a, b) => b.teachCount - a.teachCount)
        .slice(0, 3),

      topDemandedSkills: Object.entries(skillLearners)
        .map(([name, set]) => ({
          name,
          learnersCount: set.size,
          teachersCount: skillTeachers[name]?.size || 0
        }))
        .sort((a, b) => b.learnersCount - a.learnersCount)
        .slice(0, 3),

      topHubs: Object.entries(hubScores)
        .map(([nodeId, score]) => {
          const isUser = nodeId.startsWith('user_');
          let name = '';
          let photo = null;
          
          if (isUser) {
            const u = usersList.find(x => `user_${x._id.toString()}` === nodeId);
            name = u ? u.name : 'Member';
            photo = u ? u.profilePhoto : null;
          } else {
            name = nodeId.replace('skill_', '');
          }

          return {
            id: nodeId,
            name,
            photo,
            type: isUser ? 'user' : 'skill',
            degree: degrees[nodeId] || 0,
            hubScore: score,
            popularity: popularity[nodeId] || 50
          };
        })
        .sort((a, b) => b.hubScore - a.hubScore) // Sorted scientifically by Centrality/Hub Score!
        .slice(0, 3)
    };

    // 10. Compile Network Flow Statistics
    const totalStructuralEdges = links.filter(l => l.type !== 'aimatch').length;
    const totalAiMatchEdges = links.filter(l => l.type === 'aimatch').length;
    const averageCentrality = parseFloat((nodeIds.reduce((sum, n) => sum + centralityMap[n], 0) / nodeIds.length).toFixed(3));

    return res.json({
      nodes,
      links,
      highlights: highlightSummary,
      flowStats: {
        totalStructuralEdges,
        totalAiMatchEdges,
        averageCentrality,
        totalFlowPaths: links.length,
        flowVelocity: 'Optimal (60FPS)',
        knowledgeTransferVol: links.length * 12 // Simulated volume indices
      }
    });

  } catch (error) {
    console.error('Graph API Error:', error);
    res.status(500).json({ error: 'Failed to compile community knowledge graph data.' });
  }
});

export default router;
