const mongoose = require('mongoose');

const conversationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    aiProfileId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AIProfile',
      required: true,
      index: true,
    },
    lastMessage: {
      type: String,
      default: '',
    },
    lastMessageAt: {
      type: Date,
      default: Date.now,
    },
    unreadCount: {
      type: Number,
      default: 0,
    },
    memory: {
      userFacts: {
        type: [String],
        default: [],
      },
      topicsDiscussed: {
        type: [String],
        default: [],
      },
      mood: {
        type: String,
        default: 'neutral',
      },
      userLanguagePreference: {
        type: String,
        default: 'hinglish',
      },
      summary: {
        type: String,
        default: '',
      },
    },
  },
  { timestamps: true }
);

conversationSchema.index({ userId: 1, aiProfileId: 1 }, { unique: true });

module.exports = mongoose.model('Conversation', conversationSchema);
