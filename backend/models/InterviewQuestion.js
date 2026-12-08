'use strict';
const mongoose = require('mongoose');

const InterviewQuestionSchema = new mongoose.Schema(
  {
    interviewId: { type: mongoose.Schema.Types.ObjectId, ref: 'Interview', required: true, index: true },
    order: { type: Number, required: true, min: 1 },
    questionText: { type: String, required: true },
    topic: { type: String, default: 'General' },
    expectedKeyPoints: [{ type: String }],
    userAnswer: { type: String, default: '' },
    transcriptUsed: { type: Boolean, default: false },
    answeredAt: { type: Date, default: null },
    evaluation: {
      technicalAccuracy: { type: Number, min: 0, max: 100, default: null },
      communicationQuality: { type: Number, min: 0, max: 100, default: null },
      relevance: { type: Number, min: 0, max: 100, default: null },
      problemSolving: { type: Number, min: 0, max: 100, default: null },
      measurableClarity: { type: Number, min: 0, max: 100, default: null },
      feedback: { type: String, default: '' },
      improvedAnswer: { type: String, default: '' },
      strengths: [{ type: String }],
      gaps: [{ type: String }]
    }
  },
  { timestamps: true }
);

InterviewQuestionSchema.index({ interviewId: 1, order: 1 }, { unique: true });

module.exports = mongoose.models.InterviewQuestion || mongoose.model('InterviewQuestion', InterviewQuestionSchema);
