'use strict';
const mongoose = require('mongoose');

const InterviewFeedbackSchema = new mongoose.Schema(
  {
    interviewId: { type: mongoose.Schema.Types.ObjectId, ref: 'Interview', required: true, unique: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    overallScore: { type: Number, min: 0, max: 100, required: true },
    technicalScore: { type: Number, min: 0, max: 100, required: true },
    communicationScore: { type: Number, min: 0, max: 100, required: true },
    problemSolvingScore: { type: Number, min: 0, max: 100, required: true },
    relevanceScore: { type: Number, min: 0, max: 100, required: true },
    strongPoints: [{ type: String }],
    weakAreas: [{ type: String }],
    recommendedTopics: [{ type: String }],
    improvementRoadmap: [
      {
        week: { type: String },
        focus: { type: String },
        actionItem: { type: String }
      }
    ],
    summaryNote: { type: String, default: '' },
    isDemoMode: { type: Boolean, default: false }
  },
  { timestamps: true }
);

InterviewFeedbackSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.models.InterviewFeedback || mongoose.model('InterviewFeedback', InterviewFeedbackSchema);
