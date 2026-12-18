const express = require('express');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const { AIProfile } = require('../models/AIProfile');
const Match = require('../models/Match');
const { protect } = require('../middleware/auth');
const { extractUserMemory, generateAIReply } = require('../services/aiBrain');

const router = express.Router();

// GET /api/chat/conversations
router.get('/conversations', protect, async (req, res) => {
  try {
    const targetGender = req.user.gender === 'girl' ? 'boy' : 'girl';

    const conversations = await Conversation.find({ userId: req.user._id })
      .populate('aiProfileId')
      .sort({ lastMessageAt: -1 })
      .lean();

    const filtered = conversations
      .filter((c) => c.aiProfileId && c.aiProfileId.gender === targetGender && c.aiProfileId.isActive)
      .map((c) => ({
        _id: c._id,
        lastMessage: c.lastMessage,
        lastMessageAt: c.lastMessageAt,
        unreadCount: c.unreadCount,
        profile: {
          _id: c.aiProfileId._id,
          name: c.aiProfileId.name,
          gender: c.aiProfileId.gender,
          age: c.aiProfileId.age,
          avatar: c.aiProfileId.avatar,
          gallery: c.aiProfileId.gallery,
          bio: c.aiProfileId.bio,
          personality: c.aiProfileId.personality,
          interests: c.aiProfileId.interests,
          city: c.aiProfileId.city,
          occupation: c.aiProfileId.occupation,
          isOnline: c.aiProfileId.isOnline,
          voicePitch: c.aiProfileId.voicePitch,
          voiceRate: c.aiProfileId.voiceRate,
        },
      }));

    return res.json({ conversations: filtered });
  } catch (err) {
    console.error('Get conversations error:', err);
    return res.status(500).json({ message: 'Failed to load conversations' });
  }
});

// POST /api/chat/conversations/start/:aiProfileId
router.post('/conversations/start/:aiProfileId', protect, async (req, res) => {
  try {
    const targetGender = req.user.gender === 'girl' ? 'boy' : 'girl';
    const profile = await AIProfile.findOne({
      _id: req.params.aiProfileId,
      gender: targetGender,
      isActive: true,
    });

    if (!profile) {
      return res.status(404).json({ message: 'Profile not found' });
    }

    await Match.findOneAndUpdate(
      { userId: req.user._id, aiProfileId: profile._id },
      { status: 'matched' },
      { upsert: true }
    );

    let conversation = await Conversation.findOne({
      userId: req.user._id,
      aiProfileId: profile._id,
    });

    if (!conversation) {
      const greeting =
        profile.languageStyle === 'english'
          ? `Hey ${req.user.name.split(' ')[0]}! 😊 Really glad we matched. How's your day going?`
          : `Hey ${req.user.name.split(' ')[0]}! 😊 Kya kar rahe ho aaj?`;
      conversation = await Conversation.create({
        userId: req.user._id,
        aiProfileId: profile._id,
        lastMessage: greeting,
        lastMessageAt: new Date(),
        unreadCount: 0,
        memory: {
          userFacts: [],
          topicsDiscussed: [],
          mood: 'neutral',
          userLanguagePreference: profile.languageStyle || 'hinglish',
        },
      });
      await Message.create({
        conversationId: conversation._id,
        senderType: 'ai',
        senderId: profile._id,
        type: 'text',
        content: greeting,
      });
    }

    return res.json({ conversationId: conversation._id });
  } catch (err) {
    console.error('Start conversation error:', err);
    return res.status(500).json({ message: 'Failed to start conversation' });
  }
});

// GET /api/chat/conversations/:conversationId/messages
router.get('/conversations/:conversationId/messages', protect, async (req, res) => {
  try {
    const conversation = await Conversation.findOne({
      _id: req.params.conversationId,
      userId: req.user._id,
    }).populate('aiProfileId');

    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found' });
    }

    await Message.updateMany(
      { conversationId: conversation._id, senderType: 'ai', readAt: null },
      { $set: { readAt: new Date() } }
    );

    if (conversation.unreadCount > 0) {
      conversation.unreadCount = 0;
      await conversation.save();
    }

    const messages = await Message.find({ conversationId: conversation._id })
      .sort({ createdAt: 1 })
      .limit(200)
      .lean();

    const p = conversation.aiProfileId;

    return res.json({
      conversation: {
        _id: conversation._id,
        memory: conversation.memory,
        profile: p
          ? {
              _id: p._id,
              name: p.name,
              gender: p.gender,
              age: p.age,
              avatar: p.avatar,
              gallery: p.gallery,
              bio: p.bio,
              personality: p.personality,
              interests: p.interests,
              city: p.city,
              occupation: p.occupation,
              isOnline: p.isOnline,
              voicePitch: p.voicePitch,
              voiceRate: p.voiceRate,
            }
          : null,
      },
      messages,
    });
  } catch (err) {
    console.error('Get messages error:', err);
    return res.status(500).json({ message: 'Failed to load messages' });
  }
});

// POST /api/chat/conversations/:conversationId/messages (HTTP fallback)
router.post('/conversations/:conversationId/messages', protect, async (req, res) => {
  try {
    const { content, type = 'text', mediaUrl = '', durationSec = 0 } = req.body;
    const conversation = await Conversation.findOne({
      _id: req.params.conversationId,
      userId: req.user._id,
    }).populate('aiProfileId');

    if (!conversation || !conversation.aiProfileId) {
      return res.status(404).json({ message: 'Conversation not found' });
    }

    const userMsg = await Message.create({
      conversationId: conversation._id,
      senderType: 'user',
      senderId: req.user._id,
      type,
      content: content || '',
      mediaUrl,
      durationSec,
    });

    const updatedMemory = extractUserMemory(content || '', conversation.memory);
    conversation.memory = updatedMemory;
    conversation.lastMessage = type === 'voice' ? '🎤 Voice message' : type === 'image' ? '📷 Photo' : content;
    conversation.lastMessageAt = new Date();
    await conversation.save();

    const history = await Message.find({ conversationId: conversation._id })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    const aiReplyData = await generateAIReply({
      aiProfile: conversation.aiProfileId,
      user: req.user,
      conversation,
      userMessage: content || (type === 'voice' ? 'Sent a voice message' : 'Sent a photo'),
      historyMessages: history.reverse(),
    });

    const aiMsg = await Message.create({
      conversationId: conversation._id,
      senderType: 'ai',
      senderId: conversation.aiProfileId._id,
      type: aiReplyData.type || 'text',
      content: aiReplyData.content || '',
      mediaUrl: aiReplyData.mediaUrl || '',
      durationSec: aiReplyData.durationSec || 0,
    });

    conversation.lastMessage =
      aiMsg.type === 'voice' ? '🎤 Voice message' : aiMsg.type === 'image' ? '📷 Photo' : aiMsg.content;
    conversation.lastMessageAt = new Date();
    await conversation.save();
    await AIProfile.findByIdAndUpdate(conversation.aiProfileId._id, { $inc: { messageCount: 1 } });

    return res.status(201).json({ userMessage: userMsg, aiMessage: aiMsg });
  } catch (err) {
    console.error('HTTP send message error:', err);
    return res.status(500).json({ message: 'Failed to send message' });
  }
});

module.exports = router;
