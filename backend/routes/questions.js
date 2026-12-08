'use strict';
const express = require('express');
const { authenticate } = require('../middleware/auth');
const {
  listQuestionBank,
  findQuestionBankById,
  listUserBookmarks,
  toggleBookmark
} = require('../lib/store');
const { TOPICS } = require('../data/seedQuestions');

const router = express.Router();

// GET /api/questions
router.get('/', authenticate, async (req, res, next) => {
  try {
    const { topic, difficulty, search, bookmarkedOnly } = req.query;
    const questions = await listQuestionBank({ topic, difficulty, search });
    const bookmarks = await listUserBookmarks(req.user._id);
    const bmMap = new Map(bookmarks.map((b) => [String(b.questionId), b]));

    let enriched = questions.map((q) => {
      const state = bmMap.get(String(q._id));
      return {
        ...q,
        bookmarked: Boolean(state?.bookmarked),
        completed: Boolean(state?.completed)
      };
    });

    if (bookmarkedOnly === 'true') {
      enriched = enriched.filter((q) => q.bookmarked);
    }

    res.json({ questions: enriched, topics: TOPICS });
  } catch (err) {
    next(err);
  }
});

// GET /api/questions/:id
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const q = await findQuestionBankById(req.params.id);
    if (!q) return res.status(404).json({ error: 'Question not found.' });
    const bookmarks = await listUserBookmarks(req.user._id);
    const state = bookmarks.find((b) => String(b.questionId) === String(q._id));
    res.json({
      question: {
        ...q,
        bookmarked: Boolean(state?.bookmarked),
        completed: Boolean(state?.completed)
      }
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/questions/:id/bookmark
router.post('/:id/bookmark', authenticate, async (req, res, next) => {
  try {
    const q = await findQuestionBankById(req.params.id);
    if (!q) return res.status(404).json({ error: 'Question not found.' });
    const mode = req.body?.mode === 'complete' ? 'complete' : 'bookmark';
    const state = await toggleBookmark(req.user._id, q._id, mode);
    res.json({
      questionId: q._id,
      bookmarked: Boolean(state.bookmarked),
      completed: Boolean(state.completed)
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
