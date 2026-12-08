'use strict';
const express = require('express');
const { authenticate, requireAdmin } = require('../middleware/auth');
const {
  listUsers,
  deleteUser,
  listAllInterviews,
  listQuestionBank,
  createQuestionBankItem,
  updateQuestionBankItem,
  deleteQuestionBankItem,
  listAdminLogs,
  logAdminEvent
} = require('../lib/store');
const { TOPICS } = require('../data/seedQuestions');
const { getAiStatus } = require('../services/aiService');

const router = express.Router();

router.use(authenticate, requireAdmin);

// GET /api/admin/dashboard
router.get('/dashboard', async (_req, res, next) => {
  try {
    const users = await listUsers();
    const interviews = await listAllInterviews();
    const questions = await listQuestionBank({});
    const logs = await listAdminLogs(60);

    const activeUsers = users.filter((u) => u.isActive !== false).length;
    const completed = interviews.filter((i) => i.status === 'completed');
    const avgScore = completed.length
      ? Math.round(completed.reduce((s, i) => s + (i.overallScore || 0), 0) / completed.length)
      : 0;

    const aiLogs = logs.filter((l) => l.eventType === 'AI_CALL');
    const geminiCalls = aiLogs.filter((l) => l.providerMode === 'gemini-live').length;
    const demoCalls = aiLogs.filter((l) => l.providerMode === 'demo-fallback').length;

    const typeBreakdown = ['Technical', 'HR', 'Behavioral', 'Coding', 'Resume-Based'].map((t) => ({
      type: t,
      count: interviews.filter((i) => i.interviewType === t).length
    }));

    const topicBreakdown = TOPICS.map((topic) => ({
      topic,
      count: questions.filter((q) => q.topic === topic).length
    }));

    res.json({
      aiStatus: getAiStatus(),
      overview: {
        totalUsers: users.length,
        activeUsers,
        totalInterviews: interviews.length,
        completedInterviews: completed.length,
        averageScore: avgScore,
        totalQuestions: questions.length,
        aiUsage: {
          totalCalls: aiLogs.length,
          geminiLiveCalls: geminiCalls,
          demoFallbackCalls: demoCalls
        }
      },
      typeBreakdown,
      topicBreakdown,
      recentLogs: logs.slice(0, 15)
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/users
router.get('/users', async (_req, res, next) => {
  try {
    const users = await listUsers();
    const safe = users.map((u) => ({
      id: String(u._id),
      name: u.name,
      email: u.email,
      role: u.role,
      targetRole: u.targetRole,
      experienceLevel: u.experienceLevel,
      isActive: u.isActive !== false,
      lastLoginAt: u.lastLoginAt,
      createdAt: u.createdAt
    }));
    res.json({ users: safe });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/admin/users/:id
router.delete('/users/:id', async (req, res, next) => {
  try {
    if (String(req.params.id) === String(req.user._id)) {
      return res.status(400).json({ error: 'Admins cannot delete their own active account.' });
    }
    const deleted = await deleteUser(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'User not found.' });
    await logAdminEvent({
      eventType: 'USER_ACTION',
      actorId: req.user._id,
      feature: 'admin-delete-user',
      details: `Deleted user ${req.params.id}`
    });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

// POST /api/admin/questions
router.post('/questions', async (req, res, next) => {
  try {
    const { topic, difficulty = 'Medium', question, answer, explanation, tags = [] } = req.body || {};
    if (!TOPICS.includes(topic)) {
      return res.status(400).json({ error: `Invalid topic. Must be one of: ${TOPICS.join(', ')}` });
    }
    if (!question || !answer || !explanation) {
      return res.status(400).json({ error: 'question, answer, and explanation are required.' });
    }
    const created = await createQuestionBankItem({
      topic,
      difficulty,
      question: String(question).trim(),
      answer: String(answer).trim(),
      explanation: String(explanation).trim(),
      tags: Array.isArray(tags) ? tags : [],
      createdBy: req.user._id
    });
    await logAdminEvent({
      eventType: 'QUESTION_UPDATE',
      actorId: req.user._id,
      feature: 'admin-create-question',
      details: `Added question under ${topic}`
    });
    res.status(201).json({ question: created });
  } catch (err) {
    next(err);
  }
});

// PUT /api/admin/questions/:id
router.put('/questions/:id', async (req, res, next) => {
  try {
    const { topic, difficulty, question, answer, explanation, tags } = req.body || {};
    const patch = {};
    if (topic) {
      if (!TOPICS.includes(topic)) return res.status(400).json({ error: 'Invalid topic.' });
      patch.topic = topic;
    }
    if (difficulty) patch.difficulty = difficulty;
    if (question) patch.question = String(question).trim();
    if (answer) patch.answer = String(answer).trim();
    if (explanation) patch.explanation = String(explanation).trim();
    if (Array.isArray(tags)) patch.tags = tags;

    const updated = await updateQuestionBankItem(req.params.id, patch);
    if (!updated) return res.status(404).json({ error: 'Question not found.' });
    res.json({ question: updated });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/admin/questions/:id
router.delete('/questions/:id', async (req, res, next) => {
  try {
    const removed = await deleteQuestionBankItem(req.params.id);
    if (!removed) return res.status(404).json({ error: 'Question not found.' });
    await logAdminEvent({
      eventType: 'QUESTION_UPDATE',
      actorId: req.user._id,
      feature: 'admin-delete-question',
      details: `Deleted question ${req.params.id}`
    });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

module.exports = router;
