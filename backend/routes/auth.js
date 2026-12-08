'use strict';
const crypto = require('crypto');
const express = require('express');
const bcrypt = require('bcryptjs');
const {
  findUserByEmail,
  createUser,
  updateUser,
  hashResetToken,
  logAdminEvent
} = require('../lib/store');
const { signToken, authenticate } = require('../middleware/auth');

const router = express.Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function sanitizeUser(user) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
    targetRole: user.targetRole,
    experienceLevel: user.experienceLevel,
    skills: user.skills || [],
    bio: user.bio || '',
    createdAt: user.createdAt
  };
}

// POST /api/auth/register
router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password, targetRole, experienceLevel } = req.body || {};
    if (!name || String(name).trim().length < 2) {
      return res.status(400).json({ error: 'Name must be at least 2 characters.' });
    }
    if (!email || !EMAIL_RE.test(String(email).trim())) {
      return res.status(400).json({ error: 'Valid email address is required.' });
    }
    if (!password || String(password).length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    const existing = await findUserByEmail(email);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    const user = await createUser({
      name: String(name).trim(),
      email: String(email).toLowerCase().trim(),
      passwordHash,
      role: 'user',
      targetRole: targetRole ? String(targetRole).trim() : 'Full Stack Developer',
      experienceLevel: experienceLevel || 'Fresher'
    });

    await logAdminEvent({
      eventType: 'USER_ACTION',
      actorId: user._id,
      feature: 'register',
      details: `New user registered: ${user.email}`
    });

    const token = signToken(user);
    res.status(201).json({ token, user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/login
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = await findUserByEmail(email);
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const ok = await bcrypt.compare(String(password), user.passwordHash);
    if (!ok) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const updated = await updateUser(user._id, { lastLoginAt: new Date().toISOString() });
    const token = signToken(updated || user);
    res.json({ token, user: sanitizeUser(updated || user) });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me
router.get('/me', authenticate, (req, res) => {
  res.json({ user: sanitizeUser(req.user) });
});

// PUT /api/auth/profile
router.put('/profile', authenticate, async (req, res, next) => {
  try {
    const { name, targetRole, experienceLevel, skills, bio } = req.body || {};
    const patch = {};
    if (name && String(name).trim().length >= 2) patch.name = String(name).trim();
    if (targetRole) patch.targetRole = String(targetRole).trim();
    if (experienceLevel) patch.experienceLevel = experienceLevel;
    if (Array.isArray(skills)) patch.skills = skills.map((s) => String(s).trim()).filter(Boolean).slice(0, 20);
    if (typeof bio === 'string') patch.bio = bio.slice(0, 400);

    const updated = await updateUser(req.user._id, patch);
    res.json({ user: sanitizeUser(updated) });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/forgot-password
router.post('/forgot-password', async (req, res, next) => {
  try {
    const { email } = req.body || {};
    if (!email || !EMAIL_RE.test(String(email).trim())) {
      return res.status(400).json({ error: 'Valid email address is required.' });
    }
    const user = await findUserByEmail(email);
    if (!user) {
      return res.json({
        message: 'If an account matches that email, a password reset code has been generated.'
      });
    }

    const rawCode = crypto.randomBytes(4).toString('hex').toUpperCase();
    await updateUser(user._id, {
      resetTokenHash: hashResetToken(rawCode),
      resetTokenExpiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString()
    });

    // In local/dev mode without SMTP, surface demo reset code clearly in response so workflow is testable end-to-end
    res.json({
      message: 'Password reset code generated (valid for 15 minutes).',
      demoResetCode: process.env.NODE_ENV === 'production' ? undefined : rawCode
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/reset-password
router.post('/reset-password', async (req, res, next) => {
  try {
    const { email, code, newPassword } = req.body || {};
    if (!email || !code || !newPassword || String(newPassword).length < 6) {
      return res.status(400).json({ error: 'Email, reset code, and new password (min 6 chars) are required.' });
    }
    const user = await findUserByEmail(email);
    if (!user || !user.resetTokenHash || !user.resetTokenExpiresAt) {
      return res.status(400).json({ error: 'Invalid or expired reset code.' });
    }
    if (new Date(user.resetTokenExpiresAt).getTime() < Date.now()) {
      return res.status(400).json({ error: 'Reset code has expired. Please request a new one.' });
    }
    if (hashResetToken(String(code).trim().toUpperCase()) !== user.resetTokenHash) {
      return res.status(400).json({ error: 'Invalid reset code.' });
    }

    const passwordHash = await bcrypt.hash(String(newPassword), 10);
    await updateUser(user._id, {
      passwordHash,
      resetTokenHash: null,
      resetTokenExpiresAt: null
    });

    res.json({ message: 'Password updated successfully. You can now sign in.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
