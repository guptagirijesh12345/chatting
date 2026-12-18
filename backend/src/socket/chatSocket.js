const User = require('../models/User');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const Settings = require('../models/Settings');
const { AIProfile } = require('../models/AIProfile');
const { verifyToken } = require('../middleware/auth');
const { extractUserMemory, generateAIReply } = require('../services/aiBrain');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function setupChatSocket(io) {
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error('Unauthorized'));
      const decoded = verifyToken(token);
      const user = await User.findById(decoded.id);
      if (!user || !user.isActive) return next(new Error('Unauthorized'));
      socket.user = user;
      next();
    } catch (err) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.user._id.toString();
    const userRoom = `user:${userId}`;
    socket.join(userRoom);

    User.findByIdAndUpdate(userId, { lastSeen: new Date() }).catch(() => {});

    socket.on('join_conversation', ({ conversationId }) => {
      if (conversationId) {
        socket.join(`conv:${conversationId}`);
      }
    });

    socket.on('send_message', async (payload, callback) => {
      try {
        const { conversationId, content = '', type = 'text', mediaUrl = '', durationSec = 0 } = payload || {};
        if (!conversationId || (!content.trim() && !mediaUrl)) {
          if (callback) callback({ ok: false, message: 'Message content required' });
          return;
        }

        const conversation = await Conversation.findOne({
          _id: conversationId,
          userId: socket.user._id,
        }).populate('aiProfileId');

        if (!conversation || !conversation.aiProfileId) {
          if (callback) callback({ ok: false, message: 'Conversation not found' });
          return;
        }

        const aiProfile = conversation.aiProfileId;

        // 1. Save & emit user message
        const userMsg = await Message.create({
          conversationId: conversation._id,
          senderType: 'user',
          senderId: socket.user._id,
          type,
          content: content.trim(),
          mediaUrl,
          durationSec,
        });

        // 2. Update persistent MongoDB conversation memory
        conversation.memory = extractUserMemory(content.trim(), conversation.memory);
        conversation.lastMessage =
          type === 'voice' ? '🎤 Voice message' : type === 'image' ? '📷 Photo' : content.trim();
        conversation.lastMessageAt = new Date();
        await conversation.save();

        io.to(userRoom).emit('receive_message', {
          conversationId: conversation._id.toString(),
          message: userMsg,
        });

        if (callback) callback({ ok: true, message: userMsg });

        // 3. Natural human-like async pipeline
        const settings = await Settings.findOne({ key: 'global' }).lean();
        const useNaturalDelay = settings ? settings.enableNaturalTypingDelay : true;

        // Short pause before "reading" message
        if (useNaturalDelay) {
          await sleep(500 + Math.floor(Math.random() * 600));
        }

        userMsg.readAt = new Date();
        await userMsg.save();
        io.to(userRoom).emit('messages_read', {
          conversationId: conversation._id.toString(),
          messageIds: [userMsg._id.toString()],
          readAt: userMsg.readAt,
        });

        // Emit typing start
        io.to(userRoom).emit('ai_typing', {
          conversationId: conversation._id.toString(),
          aiProfileId: aiProfile._id.toString(),
          isTyping: true,
        });

        const recentHistory = await Message.find({ conversationId: conversation._id })
          .sort({ createdAt: -1 })
          .limit(20)
          .lean();

        const promptInput =
          content.trim() ||
          (type === 'voice' ? 'Hey, I just sent you a voice note!' : 'Hey, look at this photo I sent!');

        const aiReplyData = await generateAIReply({
          aiProfile,
          user: socket.user,
          conversation,
          userMessage: promptInput,
          historyMessages: recentHistory.reverse(),
        });

        // Realistic typing duration proportional to reply length
        if (useNaturalDelay) {
          const minMs = aiProfile.responseDelayMinMs || 1100;
          const maxMs = aiProfile.responseDelayMaxMs || 3400;
          const charDelay = Math.min(maxMs, Math.max(minMs, (aiReplyData.content?.length || 30) * 35));
          await sleep(charDelay);
        }

        io.to(userRoom).emit('ai_typing', {
          conversationId: conversation._id.toString(),
          aiProfileId: aiProfile._id.toString(),
          isTyping: false,
        });

        const aiMsg = await Message.create({
          conversationId: conversation._id,
          senderType: 'ai',
          senderId: aiProfile._id,
          type: aiReplyData.type || 'text',
          content: aiReplyData.content || '',
          mediaUrl: aiReplyData.mediaUrl || '',
          durationSec: aiReplyData.durationSec || 0,
        });

        conversation.lastMessage =
          aiMsg.type === 'voice'
            ? '🎤 Voice message'
            : aiMsg.type === 'image'
            ? '📷 Photo'
            : aiMsg.content;
        conversation.lastMessageAt = new Date();
        await conversation.save();
        await AIProfile.findByIdAndUpdate(aiProfile._id, { $inc: { messageCount: 1 } });

        io.to(userRoom).emit('receive_message', {
          conversationId: conversation._id.toString(),
          message: aiMsg,
        });
      } catch (err) {
        console.error('Socket send_message error:', err);
        if (callback) callback({ ok: false, message: 'Failed to send message' });
      }
    });

    socket.on('disconnect', () => {
      User.findByIdAndUpdate(userId, { lastSeen: new Date() }).catch(() => {});
    });
  });
}

module.exports = setupChatSocket;
