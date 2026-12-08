'use strict';
const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, 'Invalid email address']
    },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    targetRole: { type: String, default: 'Full Stack Developer', trim: true, maxlength: 80 },
    experienceLevel: {
      type: String,
      enum: ['Fresher', 'Junior (1-2 yrs)', 'Mid-Level (3-5 yrs)', 'Senior (5+ yrs)'],
      default: 'Fresher'
    },
    skills: [{ type: String, trim: true }],
    bio: { type: String, default: '', maxlength: 400 },
    isActive: { type: Boolean, default: true },
    lastLoginAt: { type: Date, default: Date.now },
    resetTokenHash: { type: String, default: null },
    resetTokenExpiresAt: { type: Date, default: null }
  },
  { timestamps: true }
);

UserSchema.index({ role: 1, isActive: 1 });

module.exports = mongoose.models.User || mongoose.model('User', UserSchema);
