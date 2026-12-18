const mongoose = require('mongoose');

const settingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'global',
      unique: true,
    },
    llmProvider: {
      type: String,
      enum: ['smart_fallback', 'openai', 'gemini', 'groq', 'openrouter'],
      default: 'smart_fallback',
    },
    llmApiKey: {
      type: String,
      default: '',
    },
    llmModel: {
      type: String,
      default: 'gpt-4o-mini',
    },
    llmBaseUrl: {
      type: String,
      default: '',
    },
    temperature: {
      type: Number,
      min: 0,
      max: 1.5,
      default: 0.85,
    },
    enableNaturalTypingDelay: {
      type: Boolean,
      default: true,
    },
    enableVoiceMessages: {
      type: Boolean,
      default: true,
    },
    enableImageReplies: {
      type: Boolean,
      default: true,
    },
    defaultRadiusKm: {
      type: Number,
      default: 50,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Settings', settingsSchema);
