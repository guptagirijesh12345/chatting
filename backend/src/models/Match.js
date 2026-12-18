const mongoose = require('mongoose');

const matchSchema = new mongoose.Schema(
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
    status: {
      type: String,
      enum: ['liked', 'matched', 'passed'],
      default: 'matched',
    },
  },
  { timestamps: true }
);

matchSchema.index({ userId: 1, aiProfileId: 1 }, { unique: true });

module.exports = mongoose.model('Match', matchSchema);
