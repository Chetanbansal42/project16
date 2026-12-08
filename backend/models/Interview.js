'use strict';
const mongoose = require('mongoose');

const InterviewSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    jobRole: { type: String, required: true, trim: true, maxlength: 100 },
    experienceLevel: { type: String, required: true, trim: true },
    interviewType: {
      type: String,
      enum: ['Technical', 'HR', 'Behavioral', 'Coding', 'Resume-Based'],
      required: true
    },
    difficulty: { type: String, enum: ['Easy', 'Medium', 'Hard'], default: 'Medium' },
    totalQuestions: { type: Number, min: 1, max: 15, default: 5 },
    resumeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Resume', default: null },
    status: { type: String, enum: ['in_progress', 'completed'], default: 'in_progress' },
    currentQuestionIndex: { type: Number, default: 0 },
    durationSeconds: { type: Number, default: 0 },
    overallScore: { type: Number, min: 0, max: 100, default: null },
    isDemoMode: { type: Boolean, default: false },
    completedAt: { type: Date, default: null }
  },
  { timestamps: true }
);

InterviewSchema.index({ userId: 1, status: 1, createdAt: -1 });

module.exports = mongoose.models.Interview || mongoose.model('Interview', InterviewSchema);
