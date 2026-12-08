'use strict';
const express = require('express');
const { authenticate } = require('../middleware/auth');
const {
  listInterviewsByUser,
  listFeedbacksByUser,
  listResumesByUser,
  listUserBookmarks
} = require('../lib/store');
const { getAiStatus } = require('../services/aiService');

const router = express.Router();

// GET /api/dashboard/stats
router.get('/stats', authenticate, async (req, res, next) => {
  try {
    const interviews = await listInterviewsByUser(req.user._id);
    const completed = interviews.filter((i) => i.status === 'completed');
    const feedbacks = await listFeedbacksByUser(req.user._id);
    const resumes = await listResumesByUser(req.user._id);
    const bookmarks = await listUserBookmarks(req.user._id);

    const avg = (arr, fn) => (arr.length ? Math.round(arr.reduce((s, x) => s + fn(x), 0) / arr.length) : 0);

    const averageScore = avg(completed, (i) => i.overallScore || 0);
    const technicalSkillsScore = avg(feedbacks, (f) => f.technicalScore || 0);
    const communicationScore = avg(feedbacks, (f) => f.communicationScore || 0);

    // Weekly performance chart (last 7 days)
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const weeklyMap = [];
    for (let d = 6; d >= 0; d--) {
      const dt = new Date(Date.now() - d * 86400000);
      const isoDay = dt.toISOString().slice(0, 10);
      const daySessions = completed.filter((i) => String(i.completedAt || i.createdAt).slice(0, 10) === isoDay);
      const score = daySessions.length ? avg(daySessions, (s) => s.overallScore || 0) : null;
      weeklyMap.push({
        day: dayNames[dt.getDay()],
        date: isoDay,
        score: score ?? 0,
        sessions: daySessions.length
      });
    }

    const recommendedTopics = [
      ...new Set(feedbacks.flatMap((f) => f.recommendedTopics || []))
    ].slice(0, 4);

    if (recommendedTopics.length === 0) {
      recommendedTopics.push(
        'Data Structures and Algorithms',
        'JavaScript Event Loop',
        'MongoDB Indexing & Aggregation',
        'Behavioral STAR Framing'
      );
    }

    const completedQuestionsCount = bookmarks.filter((b) => b.completed).length;

    const upcomingGoals = [
      {
        id: 'goal-1',
        title: 'Complete 3 Technical Mock Interviews',
        progress: Math.min(100, Math.round((completed.length / 3) * 100)),
        target: `${completed.length}/3 done`
      },
      {
        id: 'goal-2',
        title: 'Upload & Analyze Latest PDF Resume',
        progress: resumes.length > 0 ? 100 : 0,
        target: resumes.length > 0 ? 'Completed' : 'Pending'
      },
      {
        id: 'goal-3',
        title: 'Solve 10 Question Bank Problems',
        progress: Math.min(100, Math.round((completedQuestionsCount / 10) * 100)),
        target: `${completedQuestionsCount}/10 done`
      }
    ];

    res.json({
      user: {
        name: req.user.name,
        targetRole: req.user.targetRole,
        role: req.user.role
      },
      aiStatus: getAiStatus(),
      stats: {
        totalInterviewsCompleted: completed.length,
        averageScore,
        technicalSkillsScore,
        communicationScore,
        resumesAnalyzed: resumes.length,
        bookmarkedQuestions: bookmarks.filter((b) => b.bookmarked).length
      },
      recentInterviews: interviews.slice(0, 5),
      weeklyPerformance: weeklyMap,
      recommendedTopics,
      upcomingGoals
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
