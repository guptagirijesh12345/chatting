const express = require('express');
const { AIProfile } = require('../models/AIProfile');
const Match = require('../models/Match');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const { protect } = require('../middleware/auth');

const router = express.Router();

function getOppositeGender(userGender) {
  return userGender === 'girl' ? 'boy' : 'girl';
}

function buildIcebreaker(aiProfile, user) {
  const firstName = (user?.name || '').split(' ')[0] || 'there';
  const p = aiProfile.personality || '';
  if (aiProfile.languageStyle === 'english') {
    if (p.includes('Funny')) {
      return `Hey ${firstName}! 😄 Okay quick test — tea or coffee? Your answer decides if we get along 😂`;
    }
    if (p.includes('Romantic')) {
      return `Hey ${firstName} ✨ Your profile caught my eye right away. How's your day treating you?`;
    }
    return `Hey ${firstName}! 😊 Glad we matched! What are you up to right now?`;
  }
  if (p.includes('Funny')) {
    return `Hey ${firstName}! 😄 Ek zaroori sawaal — chai ya coffee? Galat jawab pe block nahi karung${aiProfile.gender === 'girl' ? 'i' : 'a'}, promise 😂`;
  }
  if (p.includes('Romantic')) {
    return `Hey ${firstName} 💫 Match dekh ke sach mein smile aa gayi. Kya kar rahe ho aaj?`;
  }
  if (p.includes('Introvert')) {
    return `Hi ${firstName} 😊 Match hoke accha laga. Tumhe kaunsa music sunna sabse zyada pasand hai?`;
  }
  return `Hey! 😊 Kya kar rahe ho aaj?`;
}

// GET /api/discover - returns opposite-gender profiles based on logged-in user's gender
router.get('/', protect, async (req, res) => {
  try {
    const targetGender = getOppositeGender(req.user.gender);
    const { personality, search, onlineOnly } = req.query;

    const filter = {
      gender: targetGender,
      isActive: true,
    };

    if (personality && personality !== 'All') {
      filter.personality = personality;
    }
    if (onlineOnly === 'true') {
      filter.isOnline = true;
    }
    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ name: regex }, { city: regex }, { bio: regex }, { interests: regex }];
    }

    const profiles = await AIProfile.find(filter).sort({ isOnline: -1, createdAt: 1 }).lean();
    const matches = await Match.find({ userId: req.user._id }).lean();
    const matchMap = new Map(matches.map((m) => [m.aiProfileId.toString(), m.status]));

    const userCity = (req.user.city || '').toLowerCase();

    const enriched = profiles
      .map((p) => ({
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
        sameCity: userCity && (p.city || '').toLowerCase() === userCity,
        matchStatus: matchMap.get(p._id.toString()) || 'none',
      }))
      .sort((a, b) => Number(b.sameCity) - Number(a.sameCity));

    return res.json({
      targetGender,
      profiles: enriched,
    });
  } catch (err) {
    console.error('Discover error:', err);
    return res.status(500).json({ message: 'Failed to load profiles' });
  }
});

// POST /api/discover/:aiProfileId/swipe
router.post('/:aiProfileId/swipe', protect, async (req, res) => {
  try {
    const { aiProfileId } = req.params;
    const { action } = req.body; // 'like' | 'pass' | 'chat'
    const targetGender = getOppositeGender(req.user.gender);

    const profile = await AIProfile.findOne({ _id: aiProfileId, gender: targetGender, isActive: true });
    if (!profile) {
      return res.status(404).json({ message: 'Profile not found' });
    }

    if (action === 'pass') {
      await Match.findOneAndUpdate(
        { userId: req.user._id, aiProfileId: profile._id },
        { status: 'passed' },
        { upsert: true, new: true }
      );
      return res.json({ status: 'passed' });
    }

    await Match.findOneAndUpdate(
      { userId: req.user._id, aiProfileId: profile._id },
      { status: 'matched' },
      { upsert: true, new: true }
    );

    let conversation = await Conversation.findOne({
      userId: req.user._id,
      aiProfileId: profile._id,
    });

    let isNewConversation = false;
    if (!conversation) {
      isNewConversation = true;
      const icebreaker = buildIcebreaker(profile, req.user);
      conversation = await Conversation.create({
        userId: req.user._id,
        aiProfileId: profile._id,
        lastMessage: icebreaker,
        lastMessageAt: new Date(),
        unreadCount: 1,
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
        content: icebreaker,
      });
      await AIProfile.findByIdAndUpdate(profile._id, { $inc: { messageCount: 1 } });
    }

    return res.json({
      status: 'matched',
      isNewMatch: isNewConversation,
      conversationId: conversation._id,
      profile,
    });
  } catch (err) {
    console.error('Swipe error:', err);
    return res.status(500).json({ message: 'Failed to process swipe action' });
  }
});

// GET /api/discover/matches
router.get('/matches', protect, async (req, res) => {
  try {
    const targetGender = getOppositeGender(req.user.gender);
    const matches = await Match.find({ userId: req.user._id, status: 'matched' })
      .populate('aiProfileId')
      .sort({ updatedAt: -1 })
      .lean();

    const convs = await Conversation.find({ userId: req.user._id }).lean();
    const convMap = new Map(convs.map((c) => [c.aiProfileId.toString(), c]));

    const items = matches
      .filter((m) => m.aiProfileId && m.aiProfileId.gender === targetGender && m.aiProfileId.isActive)
      .map((m) => {
        const p = m.aiProfileId;
        const conv = convMap.get(p._id.toString());
        return {
          matchId: m._id,
          matchedAt: m.createdAt,
          conversationId: conv?._id || null,
          lastMessage: conv?.lastMessage || '',
          unreadCount: conv?.unreadCount || 0,
          profile: {
            _id: p._id,
            name: p.name,
            gender: p.gender,
            age: p.age,
            avatar: p.avatar,
            bio: p.bio,
            personality: p.personality,
            interests: p.interests,
            city: p.city,
            occupation: p.occupation,
            isOnline: p.isOnline,
          },
        };
      });

    return res.json({ matches: items });
  } catch (err) {
    console.error('Matches error:', err);
    return res.status(500).json({ message: 'Failed to fetch matches' });
  }
});

module.exports = router;
