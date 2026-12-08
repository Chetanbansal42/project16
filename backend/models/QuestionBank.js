'use strict';
const mongoose = require('mongoose');

const QuestionBankSchema = new mongoose.Schema(
  {
    topic: {
      type: String,
      required: true,
      enum: [
        'Data Structures and Algorithms',
        'JavaScript',
        'React.js',
        'Node.js',
        'Express.js',
        'MongoDB',
        'SQL',
        'Operating Systems',
        'DBMS',
        'Computer Networks',
        'HR Questions'
      ],
      index: true
    },
    difficulty: { type: String, enum: ['Easy', 'Medium', 'Hard'], default: 'Medium', index: true },
    question: { type: String, required: true, trim: true },
    answer: { type: String, required: true },
    explanation: { type: String, required: true },
    tags: [{ type: String, trim: true }],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null }
  },
  { timestamps: true }
);

QuestionBankSchema.index({ topic: 1, difficulty: 1 });
QuestionBankSchema.index({ question: 'text', explanation: 'text', tags: 'text' });

module.exports = mongoose.models.QuestionBank || mongoose.model('QuestionBank', QuestionBankSchema);
