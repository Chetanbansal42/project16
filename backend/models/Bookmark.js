'use strict';
const mongoose = require('mongoose');

const BookmarkSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    questionId: { type: mongoose.Schema.Types.ObjectId, ref: 'QuestionBank', required: true },
    completed: { type: Boolean, default: false },
    bookmarked: { type: Boolean, default: true }
  },
  { timestamps: true }
);

BookmarkSchema.index({ userId: 1, questionId: 1 }, { unique: true });

module.exports = mongoose.models.Bookmark || mongoose.model('Bookmark', BookmarkSchema);
