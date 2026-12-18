const express = require('express');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { protect, signToken } = require('../middleware/auth');

const router = express.Router();

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, gender, age, city, bio, interests } = req.body;

    if (!name || !email || !password || !gender) {
      return res.status(400).json({ message: 'Please fill in your name, email, password, and gender.' });
    }
    if (String(name).trim().length < 2) {
      return res.status(400).json({ message: 'Name must be at least 2 characters long.' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters long.' });
    }
    if (!['boy', 'girl'].includes(gender)) {
      return res.status(400).json({ message: 'Please select whether you are a Boy or Girl.' });
    }
    const parsedAge = Number(age) || 21;
    if (parsedAge < 18) {
      return res.status(400).json({ message: 'You must be 18 or older to create an account.' });
    }

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(409).json({ message: 'This email is already registered. Please login instead.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const defaultAvatar =
      gender === 'girl'
        ? 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=400&q=80'
        : 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=400&q=80';

    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      passwordHash,
      gender,
      role: 'user',
      age: parsedAge,
      city: city?.trim() || 'Mumbai',
      bio: bio?.trim() || 'Here to meet genuine people and have great conversations.',
      interests: Array.isArray(interests) && interests.length ? interests : ['Music', 'Coffee', 'Movies'],
      avatar: defaultAvatar,
    });

    const token = signToken(user);
    return res.status(201).json({
      message: 'Account created successfully! Welcome to VelvetChat.',
      token,
      user: user.toSafeJSON(),
    });
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({ message: 'Server error during registration' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return res.status(401).json({ message: 'Email or password not matched' });
    }
    if (!user.isActive) {
      return res.status(403).json({ message: 'Your account has been suspended by admin' });
    }

    const valid = await user.comparePassword(password);
    if (!valid) {
      return res.status(401).json({ message: 'Email or password not matched' });
    }

    user.lastSeen = new Date();
    await user.save();

    const token = signToken(user);
    return res.json({
      message: `Welcome back, ${user.name.split(' ')[0]}! Login successful.`,
      token,
      user: user.toSafeJSON(),
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ message: 'Server error during login' });
  }
});

// GET /api/auth/me
router.get('/me', protect, async (req, res) => {
  return res.json({ user: req.user.toSafeJSON() });
});

// PUT /api/auth/profile
router.put('/profile', protect, async (req, res) => {
  try {
    const { name, age, bio, interests, city, avatar } = req.body;
    const user = req.user;

    if (name !== undefined) user.name = String(name).trim().slice(0, 60);
    if (age !== undefined) {
      const parsedAge = Number(age);
      if (parsedAge < 18 || parsedAge > 99) {
        return res.status(400).json({ message: 'Age must be between 18 and 99' });
      }
      user.age = parsedAge;
    }
    if (bio !== undefined) user.bio = String(bio).trim().slice(0, 300);
    if (city !== undefined) user.city = String(city).trim().slice(0, 60);
    if (avatar !== undefined && avatar.trim()) user.avatar = avatar.trim();
    if (Array.isArray(interests)) {
      user.interests = interests.map((i) => String(i).trim()).filter(Boolean).slice(0, 10);
    }

    await user.save();
    return res.json({ user: user.toSafeJSON() });
  } catch (err) {
    console.error('Update profile error:', err);
    return res.status(500).json({ message: 'Failed to update profile' });
  }
});

module.exports = router;
