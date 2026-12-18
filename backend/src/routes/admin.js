const express = require('express');
const User = require('../models/User');
const { AIProfile, PERSONALITIES } = require('../models/AIProfile');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const Match = require('../models/Match');
const Settings = require('../models/Settings');
const { protect, adminOnly } = require('../middleware/auth');
const { callExternalLLM } = require('../services/aiBrain');

const router = express.Router();

router.use(protect, adminOnly);

// GET /api/admin/stats
router.get('/stats', async (req, res) => {
  try {
    const [
      totalUsers,
      boysCount,
      girlsCount,
      totalAIProfiles,
      aiGirlsCount,
      aiBoysCount,
      totalConversations,
      totalMessages,
      personalityBreakdown,
      recentConversations,
    ] = await Promise.all([
      User.countDocuments({ role: 'user' }),
      User.countDocuments({ role: 'user', gender: 'boy' }),
      User.countDocuments({ role: 'user', gender: 'girl' }),
      AIProfile.countDocuments(),
      AIProfile.countDocuments({ gender: 'girl' }),
      AIProfile.countDocuments({ gender: 'boy' }),
      Conversation.countDocuments(),
      Message.countDocuments(),
      AIProfile.aggregate([
        { $group: { _id: '$personality', count: { $sum: 1 }, messages: { $sum: '$messageCount' } } },
        { $sort: { messages: -1 } },
      ]),
      Conversation.find()
        .populate('userId', 'name email gender avatar city')
        .populate('aiProfileId', 'name gender personality avatar')
        .sort({ lastMessageAt: -1 })
        .limit(8)
        .lean(),
    ]);

    return res.json({
      stats: {
        totalUsers,
        boysCount,
        girlsCount,
        totalAIProfiles,
        aiGirlsCount,
        aiBoysCount,
        totalConversations,
        totalMessages,
      },
      personalityBreakdown,
      recentConversations,
      personalities: PERSONALITIES,
    });
  } catch (err) {
    console.error('Admin stats error:', err);
    return res.status(500).json({ message: 'Failed to load admin stats' });
  }
});

// --- AI PROFILES CRUD ---

// GET /api/admin/ai-profiles
router.get('/ai-profiles', async (req, res) => {
  try {
    const { gender, personality, search } = req.query;
    const filter = {};
    if (gender && ['boy', 'girl'].includes(gender)) filter.gender = gender;
    if (personality && personality !== 'All') filter.personality = personality;
    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ name: regex }, { city: regex }, { bio: regex }];
    }
    const profiles = await AIProfile.find(filter).sort({ createdAt: -1 }).lean();
    return res.json({ profiles, personalities: PERSONALITIES });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to load AI profiles' });
  }
});

// POST /api/admin/ai-profiles
router.post('/ai-profiles', async (req, res) => {
  try {
    const {
      name,
      gender,
      age,
      avatar,
      gallery,
      bio,
      personality,
      interests,
      city,
      occupation,
      languageStyle,
      systemPrompt,
      voicePitch,
      voiceRate,
      isOnline,
      isActive,
    } = req.body;

    if (!name || !gender || !age || !bio || !personality) {
      return res.status(400).json({ message: 'Name, gender, age, bio, and personality are required' });
    }
    if (Number(age) < 18) {
      return res.status(400).json({ message: 'All AI profiles must be 18+' });
    }

    const fallbackAvatar =
      gender === 'girl'
        ? 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=600&q=80'
        : 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=600&q=80';

    const profile = await AIProfile.create({
      name: name.trim(),
      gender,
      age: Number(age),
      avatar: avatar?.trim() || fallbackAvatar,
      gallery: Array.isArray(gallery) && gallery.length ? gallery : [avatar?.trim() || fallbackAvatar],
      bio: bio.trim(),
      personality,
      interests: Array.isArray(interests)
        ? interests
        : String(interests || '')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
      city: city?.trim() || 'Mumbai',
      occupation: occupation?.trim() || 'Creative Professional',
      languageStyle: languageStyle || 'hinglish',
      systemPrompt: systemPrompt || '',
      voicePitch: Number(voicePitch) || (gender === 'girl' ? 1.12 : 0.9),
      voiceRate: Number(voiceRate) || 1.0,
      isOnline: isOnline !== undefined ? Boolean(isOnline) : true,
      isActive: isActive !== undefined ? Boolean(isActive) : true,
    });

    return res.status(201).json({ profile });
  } catch (err) {
    console.error('Create AI profile error:', err);
    return res.status(500).json({ message: err.message || 'Failed to create AI profile' });
  }
});

// PUT /api/admin/ai-profiles/:id
router.put('/ai-profiles/:id', async (req, res) => {
  try {
    const update = { ...req.body };
    if (update.age !== undefined && Number(update.age) < 18) {
      return res.status(400).json({ message: 'Age must be 18+' });
    }
    if (typeof update.interests === 'string') {
      update.interests = update.interests
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    }

    const profile = await AIProfile.findByIdAndUpdate(req.params.id, update, {
      new: true,
      runValidators: true,
    });
    if (!profile) {
      return res.status(404).json({ message: 'AI profile not found' });
    }
    return res.json({ profile });
  } catch (err) {
    return res.status(500).json({ message: err.message || 'Failed to update AI profile' });
  }
});

// DELETE /api/admin/ai-profiles/:id
router.delete('/ai-profiles/:id', async (req, res) => {
  try {
    const profile = await AIProfile.findByIdAndDelete(req.params.id);
    if (!profile) {
      return res.status(404).json({ message: 'AI profile not found' });
    }
    const convs = await Conversation.find({ aiProfileId: profile._id }).select('_id');
    const convIds = convs.map((c) => c._id);
    await Promise.all([
      Message.deleteMany({ conversationId: { $in: convIds } }),
      Conversation.deleteMany({ aiProfileId: profile._id }),
      Match.deleteMany({ aiProfileId: profile._id }),
    ]);
    return res.json({ message: 'AI profile deleted' });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to delete AI profile' });
  }
});

// --- REAL USERS MANAGEMENT ---

// GET /api/admin/users
router.get('/users', async (req, res) => {
  try {
    const { gender, search } = req.query;
    const filter = { role: 'user' };
    if (gender && ['boy', 'girl'].includes(gender)) filter.gender = gender;
    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ name: regex }, { email: regex }, { city: regex }];
    }
    const users = await User.find(filter).select('-passwordHash').sort({ createdAt: -1 }).lean();
    return res.json({ users });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to load users' });
  }
});

// PATCH /api/admin/users/:id/toggle
router.patch('/users/:id/toggle', async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user || user.role === 'admin') {
      return res.status(404).json({ message: 'User not found' });
    }
    user.isActive = !user.isActive;
    await user.save();
    return res.json({ user: user.toSafeJSON() });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to update user status' });
  }
});

// --- CONVERSATIONS MONITOR ---

// GET /api/admin/conversations
router.get('/conversations', async (req, res) => {
  try {
    const conversations = await Conversation.find()
      .populate('userId', 'name email gender avatar city')
      .populate('aiProfileId', 'name gender personality avatar city')
      .sort({ lastMessageAt: -1 })
      .limit(100)
      .lean();
    return res.json({ conversations });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to load conversations' });
  }
});

// GET /api/admin/conversations/:id/messages
router.get('/conversations/:id/messages', async (req, res) => {
  try {
    const conversation = await Conversation.findById(req.params.id)
      .populate('userId', 'name email gender avatar city age')
      .populate('aiProfileId', 'name gender personality avatar city age')
      .lean();
    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found' });
    }
    const messages = await Message.find({ conversationId: conversation._id })
      .sort({ createdAt: 1 })
      .lean();
    return res.json({ conversation, messages });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to load conversation messages' });
  }
});

// --- GLOBAL LLM & PLATFORM SETTINGS ---

// GET /api/admin/settings
router.get('/settings', async (req, res) => {
  try {
    let settings = await Settings.findOne({ key: 'global' }).lean();
    if (!settings) {
      settings = await Settings.create({ key: 'global' });
    }
    return res.json({
      settings: {
        ...settings,
        hasApiKey: Boolean(settings.llmApiKey),
        llmApiKey: settings.llmApiKey ? '••••••••' + settings.llmApiKey.slice(-4) : '',
      },
    });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch settings' });
  }
});

// PUT /api/admin/settings
router.put('/settings', async (req, res) => {
  try {
    let settings = await Settings.findOne({ key: 'global' });
    if (!settings) {
      settings = new Settings({ key: 'global' });
    }

    const {
      llmProvider,
      llmApiKey,
      llmModel,
      llmBaseUrl,
      temperature,
      enableNaturalTypingDelay,
      enableVoiceMessages,
      enableImageReplies,
      defaultRadiusKm,
    } = req.body;

    if (llmProvider) settings.llmProvider = llmProvider;
    if (llmApiKey !== undefined && !String(llmApiKey).startsWith('••••')) {
      settings.llmApiKey = String(llmApiKey).trim();
    }
    if (llmModel !== undefined) settings.llmModel = String(llmModel).trim();
    if (llmBaseUrl !== undefined) settings.llmBaseUrl = String(llmBaseUrl).trim();
    if (temperature !== undefined) settings.temperature = Number(temperature);
    if (enableNaturalTypingDelay !== undefined) settings.enableNaturalTypingDelay = Boolean(enableNaturalTypingDelay);
    if (enableVoiceMessages !== undefined) settings.enableVoiceMessages = Boolean(enableVoiceMessages);
    if (enableImageReplies !== undefined) settings.enableImageReplies = Boolean(enableImageReplies);
    if (defaultRadiusKm !== undefined) settings.defaultRadiusKm = Number(defaultRadiusKm);

    await settings.save();
    return res.json({
      message: 'Settings saved successfully',
      settings: {
        ...settings.toObject(),
        hasApiKey: Boolean(settings.llmApiKey),
        llmApiKey: settings.llmApiKey ? '••••••••' + settings.llmApiKey.slice(-4) : '',
      },
    });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to update settings' });
  }
});

// POST /api/admin/settings/test-llm
router.post('/settings/test-llm', async (req, res) => {
  try {
    const settings = await Settings.findOne({ key: 'global' });
    if (!settings || settings.llmProvider === 'smart_fallback') {
      return res.json({
        ok: true,
        mode: 'smart_fallback',
        reply: 'Hey! 😊 Smart Hinglish Human-like Engine is active and ready!',
      });
    }
    const reply = await callExternalLLM({
      settings,
      systemPrompt: 'You are Priya, a friendly 23-year-old from Mumbai. Reply in 1 short Hinglish sentence.',
      historyMessages: [],
      userMessage: 'Hey! Kya chal raha hai?',
    });
    return res.json({ ok: true, mode: settings.llmProvider, reply });
  } catch (err) {
    return res.status(400).json({ ok: false, message: err.message });
  }
});

module.exports = router;
