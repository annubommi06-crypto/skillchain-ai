import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import authRoutes from './routes/auth.js';
import userRoutes from './routes/users.js';
import exchangeRoutes from './routes/exchanges.js';
import analyticsRoutes from './routes/analytics.js';
import aiRoutes from './routes/ai.js';
import graphRoutes from './routes/graph.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Basic Welcome Route
app.get('/', (req, res) => {
  res.json({
    message: 'Welcome to the SkillChain AI Backend API Service',
    status: 'healthy',
    timestamp: new Date()
  });
});

// Register routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/exchanges', exchangeRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/graph', graphRoutes);

// Database Connection
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/skillchain';

mongoose
  .connect(MONGODB_URI)
  .then(() => {
    console.log('MongoDB successfully connected!');
    app.listen(PORT, () => {
      console.log(`Server running in development mode on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.warn('MongoDB connection failed. Starting server in offline mock database fallback mode...');
    console.error(err.message);
    
    // Fallback listening so backend remains operational even if MongoDB isn't running locally
    app.listen(PORT, () => {
      console.log(`Offline server fallback listening on port ${PORT}`);
    });
  });
