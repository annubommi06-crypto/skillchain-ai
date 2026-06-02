import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true,
  },
  password: {
    type: String,
    required: true,
  },
  profilePhoto: {
    type: String,
    default: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150&q=80',
  },
  bio: {
    type: String,
    default: 'Digital bartering enthusiast & learning champion. Ready to share knowledge!',
  },
  skillsTeach: {
    type: [String],
    default: [],
  },
  skillsLearn: {
    type: [String],
    default: [],
  },
  // Efficient caching of vector embeddings for each skill tag to avoid regeneration
  skillsTeachEmbeddings: {
    type: Map,
    of: [Number],
    default: {}
  },
  skillsLearnEmbeddings: {
    type: Map,
    of: [Number],
    default: {}
  },
  rating: {
    type: Number,
    default: 5.0,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const User = mongoose.model('User', userSchema);
export default User;
