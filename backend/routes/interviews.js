'use strict';
const express = require('express');
const { authenticate } = require('../middleware/auth');
const {
  createInterview,
  findInterviewById,
  updateInterview,
  listInterviewsByUser,
  deleteInterview,
  createInterviewQuestion,
  listQuestionsForInterview,
  updateInterviewQuestion,
  createInterviewFeedback,
  findFeedbackByInterview,
  findResumeById
} = require('../lib/store');
const {
  generateInterviewQuestion,
  evaluateInterviewAnswer,
  generateFinalReport
} = require('../services/aiService');

const router = express.Router();

const VALID_TYPES = ['Technical', 'HR', 'Behavioral', 'Coding', 'Resume-Based'];
const VALID_DIFFICULTIES = ['Easy', 'Medium', 'Hard'];

// POST /api/interviews/start
router.post('/start', authenticate, async (req, res, next) => {
  try {
    const {
      jobRole = 'Full Stack Developer',
      experienceLevel = 'Fresher',
      interviewType = 'Technical',
      difficulty = 'Medium',
      totalQuestions = 5,
      resumeId = null
    } = req.body || {};

    if (!VALID_TYPES.includes(interviewType)) {
      return res.status(400).json({ error: `interviewType must be one of: ${VALID_TYPES.join(', ')}` });
    }
    if (!VALID_DIFFICULTIES.includes(difficulty)) {
      return res.status(400).json({ error: `difficulty must be one of: ${VALID_DIFFICULTIES.join(', ')}` });
    }
    const count = Math.max(1, Math.min(12, parseInt(totalQuestions, 10) || 5));

    let resumeText = '';
    if (resumeId) {
      const resume = await findResumeById(resumeId);
      if (resume && String(resume.userId) === String(req.user._id)) {
        resumeText = resume.extractedText;
      }
    }

    const firstQ = await generateInterviewQuestion({
      jobRole,
      experienceLevel,
      interviewType,
      difficulty,
      order: 1,
      previousQA: [],
      resumeText,
      actorId: req.user._id
    });

    const interview = await createInterview({
      userId: req.user._id,
      jobRole: String(jobRole).trim(),
      experienceLevel,
      interviewType,
      difficulty,
      totalQuestions: count,
      resumeId: resumeId || null,
      status: 'in_progress',
      currentQuestionIndex: 1,
      durationSeconds: 0,
      overallScore: null,
      isDemoMode: Boolean(firstQ.isDemoMode)
    });

    const qDoc = await createInterviewQuestion({
      interviewId: interview._id,
      order: 1,
      questionText: firstQ.questionText,
      topic: firstQ.topic,
      expectedKeyPoints: firstQ.expectedKeyPoints
    });

    res.status(201).json({
      interview,
      currentQuestion: qDoc,
      questions: [qDoc],
      isDemoMode: Boolean(firstQ.isDemoMode)
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/interviews/:id/answer
router.post('/:id/answer', authenticate, async (req, res, next) => {
  try {
    const interview = await findInterviewById(req.params.id);
    if (!interview || String(interview.userId) !== String(req.user._id)) {
      return res.status(404).json({ error: 'Interview session not found.' });
    }

    const { questionId, answer, transcriptUsed = false, durationSeconds } = req.body || {};
    if (!answer || String(answer).trim().length < 3) {
      return res.status(400).json({ error: 'Please provide an answer (minimum 3 characters).' });
    }

    const questions = await listQuestionsForInterview(interview._id);
    const targetQ = questionId
      ? questions.find((q) => String(q._id) === String(questionId))
      : questions[questions.length - 1];

    if (!targetQ) {
      return res.status(404).json({ error: 'Interview question not found.' });
    }

    const evalRes = await evaluateInterviewAnswer({
      jobRole: interview.jobRole,
      interviewType: interview.interviewType,
      difficulty: interview.difficulty,
      questionText: targetQ.questionText,
      expectedKeyPoints: targetQ.expectedKeyPoints,
      userAnswer: String(answer).trim(),
      actorId: req.user._id
    });

    const updatedQ = await updateInterviewQuestion(targetQ._id, {
      userAnswer: String(answer).trim(),
      transcriptUsed: Boolean(transcriptUsed),
      answeredAt: new Date().toISOString(),
      evaluation: evalRes.evaluation
    });

    if (typeof durationSeconds === 'number') {
      await updateInterview(interview._id, { durationSeconds: Math.max(0, Math.round(durationSeconds)) });
    }

    res.json({ question: updatedQ, isDemoMode: evalRes.isDemoMode });
  } catch (err) {
    next(err);
  }
});

// POST /api/interviews/:id/next-question
router.post('/:id/next-question', authenticate, async (req, res, next) => {
  try {
    const interview = await findInterviewById(req.params.id);
    if (!interview || String(interview.userId) !== String(req.user._id)) {
      return res.status(404).json({ error: 'Interview session not found.' });
    }
    if (interview.status === 'completed') {
      return res.status(400).json({ error: 'Interview is already completed.' });
    }

    const questions = await listQuestionsForInterview(interview._id);
    if (questions.length >= interview.totalQuestions) {
      return res.json({ done: true, message: 'All planned questions reached. Ready to finish interview.' });
    }

    let resumeText = '';
    if (interview.resumeId) {
      const resume = await findResumeById(interview.resumeId);
      if (resume) resumeText = resume.extractedText;
    }

    const nextOrder = questions.length + 1;
    const generated = await generateInterviewQuestion({
      jobRole: interview.jobRole,
      experienceLevel: interview.experienceLevel,
      interviewType: interview.interviewType,
      difficulty: interview.difficulty,
      order: nextOrder,
      previousQA: questions,
      resumeText,
      actorId: req.user._id
    });

    const qDoc = await createInterviewQuestion({
      interviewId: interview._id,
      order: nextOrder,
      questionText: generated.questionText,
      topic: generated.topic,
      expectedKeyPoints: generated.expectedKeyPoints
    });

    await updateInterview(interview._id, { currentQuestionIndex: nextOrder });

    res.status(201).json({
      done: false,
      currentQuestion: qDoc,
      isDemoMode: Boolean(generated.isDemoMode)
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/interviews/:id/finish
router.post('/:id/finish', authenticate, async (req, res, next) => {
  try {
    const interview = await findInterviewById(req.params.id);
    if (!interview || String(interview.userId) !== String(req.user._id)) {
      return res.status(404).json({ error: 'Interview session not found.' });
    }

    const questions = await listQuestionsForInterview(interview._id);
    const reportData = await generateFinalReport({
      interview,
      questions,
      actorId: req.user._id
    });

    const durationSeconds =
      typeof req.body?.durationSeconds === 'number'
        ? Math.max(0, Math.round(req.body.durationSeconds))
        : interview.durationSeconds;

    const updatedInterview = await updateInterview(interview._id, {
      status: 'completed',
      durationSeconds,
      overallScore: reportData.overallScore,
      isDemoMode: Boolean(reportData.isDemoMode),
      completedAt: new Date().toISOString()
    });

    const feedback = await createInterviewFeedback({
      interviewId: interview._id,
      userId: req.user._id,
      ...reportData
    });

    res.json({ interview: updatedInterview, feedback, questions });
  } catch (err) {
    next(err);
  }
});

// GET /api/interviews/history
router.get('/history', authenticate, async (req, res, next) => {
  try {
    const interviews = await listInterviewsByUser(req.user._id);
    res.json({ interviews });
  } catch (err) {
    next(err);
  }
});

// GET /api/interviews/:id/report
router.get('/:id/report', authenticate, async (req, res, next) => {
  try {
    const interview = await findInterviewById(req.params.id);
    if (!interview || (String(interview.userId) !== String(req.user._id) && req.user.role !== 'admin')) {
      return res.status(404).json({ error: 'Interview report not found.' });
    }
    const questions = await listQuestionsForInterview(interview._id);
    const feedback = await findFeedbackByInterview(interview._id);
    res.json({ interview, questions, feedback });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/interviews/:id
router.delete('/:id', authenticate, async (req, res, next) => {
  try {
    const deleted = await deleteInterview(req.params.id, req.user._id);
    if (!deleted) {
      return res.status(404).json({ error: 'Interview record not found.' });
    }
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

module.exports = router;
