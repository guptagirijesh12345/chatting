const mongoose = require('mongoose');

const PERSONALITIES = [
  'Funny Girl',
  'Friendly Girl',
  'Romantic Girl',
  'Introvert Girl',
  'Funny Boy',
  'Caring Boy',
  'Friendly Boy',
  'Romantic Boy',
];

const aiProfileSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60,
    },
    gender: {
      type: String,
      enum: ['boy', 'girl'],
      required: true,
      index: true,
    },
    age: {
      type: Number,
      required: true,
      min: 18,
      max: 65,
    },
    avatar: {
      type: String,
      required: true,
    },
    gallery: {
      type: [String],
      default: [],
    },
    bio: {
      type: String,
      required: true,
      maxlength: 400,
    },
    personality: {
      type: String,
      enum: PERSONALITIES,
      required: true,
    },
    interests: {
      type: [String],
      default: [],
    },
    city: {
      type: String,
      default: 'Mumbai',
    },
    occupation: {
      type: String,
      default: 'Creative Professional',
    },
    languageStyle: {
      type: String,
      enum: ['hinglish', 'hindi', 'english'],
      default: 'hinglish',
    },
    systemPrompt: {
      type: String,
      default: '',
    },
    voicePitch: {
      type: Number,
      default: 1.0,
    },
    voiceRate: {
      type: Number,
      default: 1.0,
    },
    responseDelayMinMs: {
      type: Number,
      default: 1200,
    },
    responseDelayMaxMs: {
      type: Number,
      default: 3500,
    },
    isOnline: {
      type: Boolean,
      default: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    messageCount: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

module.exports = {
  AIProfile: mongoose.model('AIProfile', aiProfileSchema),
  PERSONALITIES,
};
