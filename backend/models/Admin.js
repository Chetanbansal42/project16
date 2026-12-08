'use strict';
const mongoose = require('mongoose');

const AdminSchema = new mongoose.Schema(
  {
    eventType: {
      type: String,
      enum: ['AI_CALL', 'USER_ACTION', 'QUESTION_UPDATE', 'SYSTEM_ALERT'],
      required: true,
      index: true
    },
    actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    feature: { type: String, required: true, trim: true },
    providerMode: { type: String, enum: ['gemini-live', 'demo-fallback'], default: 'demo-fallback' },
    latencyMs: { type: Number, default: 0 },
    success: { type: Boolean, default: true },
    details: { type: String, default: '' }
  },
  { timestamps: true }
);

AdminSchema.index({ createdAt: -1 });

module.exports = mongoose.models.Admin || mongoose.model('Admin', AdminSchema);
