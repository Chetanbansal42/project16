'use strict';
const mongoose = require('mongoose');

const ResumeSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    fileName: { type: String, required: true, trim: true },
    fileSize: { type: Number, required: true, min: 1 },
    mimeType: { type: String, default: 'application/pdf' },
    extractedText: { type: String, required: true },
    targetRole: { type: String, default: 'Full Stack Developer', trim: true },
    analysis: {
      compatibilityScore: { type: Number, min: 0, max: 100, required: true },
      technicalSkills: [{ type: String }],
      missingSkills: [{ type: String }],
      experienceHighlights: [{ type: String }],
      projectsIdentified: [{ type: String }],
      improvementSuggestions: [{ type: String }],
      recommendedRoles: [{ type: String }],
      resumeQuestions: [{ type: String }],
      summary: { type: String, default: '' },
      isDemoMode: { type: Boolean, default: false }
    }
  },
  { timestamps: true }
);

ResumeSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.models.Resume || mongoose.model('Resume', ResumeSchema);
