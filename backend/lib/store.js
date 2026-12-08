'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const User = require('../models/User');
const Resume = require('../models/Resume');
const Interview = require('../models/Interview');
const InterviewQuestion = require('../models/InterviewQuestion');
const InterviewFeedback = require('../models/InterviewFeedback');
const QuestionBank = require('../models/QuestionBank');
const Bookmark = require('../models/Bookmark');
const AdminLog = require('../models/Admin');
const { SEED_QUESTIONS } = require('../data/seedQuestions');

const LOCAL_DB_PATH = path.join(__dirname, '..', 'data', 'localdb.json');

let useMongo = false;
let localDb = {
  users: [],
  resumes: [],
  interviews: [],
  interviewQuestions: [],
  interviewFeedbacks: [],
  questionBank: [],
  bookmarks: [],
  adminLogs: []
};

function newId() {
  return new mongoose.Types.ObjectId().toString();
}

function saveLocalDb() {
  if (useMongo) return;
  fs.mkdirSync(path.dirname(LOCAL_DB_PATH), { recursive: true });
  fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(localDb, null, 2), 'utf8');
}

function loadLocalDb() {
  if (fs.existsSync(LOCAL_DB_PATH)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(LOCAL_DB_PATH, 'utf8'));
      localDb = { ...localDb, ...parsed };
    } catch (_) {
      // keep empty defaults
    }
  }
}

function toPlain(doc) {
  if (!doc) return null;
  if (typeof doc.toObject === 'function') {
    const obj = doc.toObject();
    obj._id = String(obj._id);
    return obj;
  }
  return { ...doc, _id: String(doc._id) };
}

async function seedDefaults() {
  const adminEmail = 'admin@interviewiq.ai';
  const userEmail = 'demo@interviewiq.ai';

  if (useMongo) {
    const existingAdmin = await User.findOne({ email: adminEmail });
    if (!existingAdmin) {
      await User.create({
        name: 'Aarav Sharma (Admin)',
        email: adminEmail,
        passwordHash: await bcrypt.hash('Admin@123', 10),
        role: 'admin',
        targetRole: 'Engineering Manager',
        experienceLevel: 'Senior (5+ yrs)',
        skills: ['System Design', 'Node.js', 'MongoDB', 'React.js']
      });
    }
    const existingUser = await User.findOne({ email: userEmail });
    if (!existingUser) {
      const created = await User.create({
        name: 'Chetan Bansal',
        email: userEmail,
        passwordHash: await bcrypt.hash('Demo@123', 10),
        role: 'user',
        targetRole: 'Full Stack Developer',
        experienceLevel: 'Fresher',
        skills: ['JavaScript', 'React.js', 'Node.js', 'Express.js', 'MongoDB']
      });
      await seedSampleInterviewForUser(String(created._id));
    }
    const qCount = await QuestionBank.countDocuments();
    if (qCount === 0) {
      await QuestionBank.insertMany(SEED_QUESTIONS);
    }
    return;
  }

  // Local fallback seeding
  if (!localDb.users.some((u) => u.email === adminEmail)) {
    localDb.users.push({
      _id: newId(),
      name: 'Aarav Sharma (Admin)',
      email: adminEmail,
      passwordHash: await bcrypt.hash('Admin@123', 10),
      role: 'admin',
      targetRole: 'Engineering Manager',
      experienceLevel: 'Senior (5+ yrs)',
      skills: ['System Design', 'Node.js', 'MongoDB', 'React.js'],
      bio: 'Platform administrator & technical interviewer.',
      isActive: true,
      lastLoginAt: new Date().toISOString(),
      resetTokenHash: null,
      resetTokenExpiresAt: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
  }

  let demoUser = localDb.users.find((u) => u.email === userEmail);
  if (!demoUser) {
    demoUser = {
      _id: newId(),
      name: 'Chetan Bansal',
      email: userEmail,
      passwordHash: await bcrypt.hash('Demo@123', 10),
      role: 'user',
      targetRole: 'Full Stack Developer',
      experienceLevel: 'Fresher',
      skills: ['JavaScript', 'React.js', 'Node.js', 'Express.js', 'MongoDB'],
      bio: 'Aspiring Full Stack Engineer preparing for product-company interviews.',
      isActive: true,
      lastLoginAt: new Date().toISOString(),
      resetTokenHash: null,
      resetTokenExpiresAt: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    localDb.users.push(demoUser);
    await seedSampleInterviewForUser(demoUser._id);
  }

  if (!localDb.questionBank.length) {
    localDb.questionBank = SEED_QUESTIONS.map((q) => ({
      _id: newId(),
      ...q,
      createdBy: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }));
  }

  saveLocalDb();
}

async function seedSampleInterviewForUser(userId) {
  const now = Date.now();
  const sampleSessions = [
    {
      daysAgo: 5,
      jobRole: 'Full Stack Developer',
      experienceLevel: 'Fresher',
      interviewType: 'Technical',
      difficulty: 'Medium',
      overall: 76,
      tech: 78,
      comm: 74,
      prob: 75,
      rel: 77
    },
    {
      daysAgo: 2,
      jobRole: 'Frontend React Engineer',
      experienceLevel: 'Junior (1-2 yrs)',
      interviewType: 'Technical',
      difficulty: 'Medium',
      overall: 84,
      tech: 86,
      comm: 82,
      prob: 83,
      rel: 85
    }
  ];

  for (const s of sampleSessions) {
    const createdAt = new Date(now - s.daysAgo * 86400000).toISOString();
    const interviewDoc = await createInterview({
      userId,
      jobRole: s.jobRole,
      experienceLevel: s.experienceLevel,
      interviewType: s.interviewType,
      difficulty: s.difficulty,
      totalQuestions: 3,
      status: 'completed',
      currentQuestionIndex: 3,
      durationSeconds: 540,
      overallScore: s.overall,
      isDemoMode: true,
      completedAt: createdAt,
      createdAt
    });

    await createInterviewQuestion({
      interviewId: interviewDoc._id,
      order: 1,
      questionText: `Explain how React reconciliation and Express middleware architecture support scalable ${s.jobRole} applications.`,
      topic: s.interviewType,
      expectedKeyPoints: ['Virtual DOM keys', 'Middleware pipeline', 'Error boundary & next(err)'],
      userAnswer: 'React uses Virtual DOM diffing with unique keys to minimize DOM updates, while Express routes requests sequentially through middleware functions before centralized error handlers.',
      answeredAt: createdAt,
      evaluation: {
        technicalAccuracy: s.tech,
        communicationQuality: s.comm,
        relevance: s.rel,
        problemSolving: s.prob,
        measurableClarity: s.comm,
        feedback: 'Clear explanation covering core mechanics. Adding concrete trade-offs or edge cases would elevate it further.',
        improvedAnswer: 'Start with O(n) heuristic diffing and key stability in React, then explain Express (req, res, next) chains and 4-arg error middleware.',
        strengths: ['Accurate terminology', 'Concise structure'],
        gaps: ['Could include concrete performance edge cases']
      }
    });

    await createInterviewFeedback({
      interviewId: interviewDoc._id,
      userId,
      overallScore: s.overall,
      technicalScore: s.tech,
      communicationScore: s.comm,
      problemSolvingScore: s.prob,
      relevanceScore: s.rel,
      strongPoints: ['Solid foundational grasp of JS & React', 'Direct, structured responses'],
      weakAreas: ['Edge-case depth and scalability trade-offs'],
      recommendedTopics: ['Event Loop & Microtasks', 'MongoDB Indexing', 'System Design Basics'],
      improvementRoadmap: [
        { week: 'Week 1', focus: 'Core JS & Async', actionItem: 'Solve 5 closure and promise-chaining drills.' },
        { week: 'Week 2', focus: 'Backend Architecture', actionItem: 'Review REST status codes, JWT flow, and query indexing.' }
      ],
      summaryNote: 'Sample baseline evaluation stored for dashboard analytics.',
      isDemoMode: true,
      createdAt
    });
  }
}

async function initStore() {
  const uri = (process.env.MONGODB_URI || '').trim();
  if (uri && !uri.includes('<username>')) {
    try {
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
      useMongo = true;
      console.log('✅ Connected to MongoDB via Mongoose');
    } catch (err) {
      console.warn('⚠️  MongoDB connection failed, switching to local JSON store:', err.message);
      useMongo = false;
    }
  } else {
    console.log('ℹ️  MONGODB_URI not configured — using local JSON persistence fallback (backend/data/localdb.json)');
  }

  if (!useMongo) loadLocalDb();
  await seedDefaults();
}

function isMongoReady() {
  return useMongo;
}

// ─── Users ───────────────────────────────────────────────────────────────────
async function findUserByEmail(email) {
  const clean = String(email).toLowerCase().trim();
  if (useMongo) return toPlain(await User.findOne({ email: clean }));
  return toPlain(localDb.users.find((u) => u.email === clean) || null);
}

async function findUserById(id) {
  if (useMongo) {
    if (!mongoose.isValidObjectId(id)) return null;
    return toPlain(await User.findById(id));
  }
  return toPlain(localDb.users.find((u) => u._id === String(id)) || null);
}

async function createUser(data) {
  if (useMongo) return toPlain(await User.create(data));
  const doc = {
    _id: newId(),
    role: 'user',
    targetRole: 'Full Stack Developer',
    experienceLevel: 'Fresher',
    skills: [],
    bio: '',
    isActive: true,
    lastLoginAt: new Date().toISOString(),
    resetTokenHash: null,
    resetTokenExpiresAt: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...data
  };
  localDb.users.push(doc);
  saveLocalDb();
  return toPlain(doc);
}

async function updateUser(id, patch) {
  if (useMongo) {
    if (!mongoose.isValidObjectId(id)) return null;
    return toPlain(await User.findByIdAndUpdate(id, patch, { new: true, runValidators: true }));
  }
  const idx = localDb.users.findIndex((u) => u._id === String(id));
  if (idx === -1) return null;
  localDb.users[idx] = { ...localDb.users[idx], ...patch, updatedAt: new Date().toISOString() };
  saveLocalDb();
  return toPlain(localDb.users[idx]);
}

async function listUsers() {
  if (useMongo) return (await User.find().sort({ createdAt: -1 })).map(toPlain);
  return [...localDb.users].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).map(toPlain);
}

async function deleteUser(id) {
  if (useMongo) {
    if (!mongoose.isValidObjectId(id)) return false;
    const res = await User.findByIdAndDelete(id);
    return Boolean(res);
  }
  const before = localDb.users.length;
  localDb.users = localDb.users.filter((u) => u._id !== String(id));
  saveLocalDb();
  return localDb.users.length < before;
}

// ─── Resumes ─────────────────────────────────────────────────────────────────
async function createResume(data) {
  if (useMongo) return toPlain(await Resume.create(data));
  const doc = { _id: newId(), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), ...data };
  localDb.resumes.unshift(doc);
  saveLocalDb();
  return toPlain(doc);
}

async function listResumesByUser(userId) {
  if (useMongo) return (await Resume.find({ userId }).sort({ createdAt: -1 })).map(toPlain);
  return localDb.resumes
    .filter((r) => String(r.userId) === String(userId))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .map(toPlain);
}

async function findResumeById(id) {
  if (useMongo) {
    if (!mongoose.isValidObjectId(id)) return null;
    return toPlain(await Resume.findById(id));
  }
  return toPlain(localDb.resumes.find((r) => r._id === String(id)) || null);
}

async function deleteResume(id, userId) {
  if (useMongo) {
    if (!mongoose.isValidObjectId(id)) return false;
    const res = await Resume.findOneAndDelete({ _id: id, userId });
    return Boolean(res);
  }
  const before = localDb.resumes.length;
  localDb.resumes = localDb.resumes.filter((r) => !(r._id === String(id) && String(r.userId) === String(userId)));
  saveLocalDb();
  return localDb.resumes.length < before;
}

// ─── Interviews & Questions & Feedback ───────────────────────────────────────
async function createInterview(data) {
  if (useMongo) return toPlain(await Interview.create(data));
  const nowIso = data.createdAt || new Date().toISOString();
  const doc = { _id: newId(), createdAt: nowIso, updatedAt: nowIso, ...data };
  localDb.interviews.unshift(doc);
  saveLocalDb();
  return toPlain(doc);
}

async function findInterviewById(id) {
  if (useMongo) {
    if (!mongoose.isValidObjectId(id)) return null;
    return toPlain(await Interview.findById(id));
  }
  return toPlain(localDb.interviews.find((i) => i._id === String(id)) || null);
}

async function updateInterview(id, patch) {
  if (useMongo) {
    if (!mongoose.isValidObjectId(id)) return null;
    return toPlain(await Interview.findByIdAndUpdate(id, patch, { new: true }));
  }
  const idx = localDb.interviews.findIndex((i) => i._id === String(id));
  if (idx === -1) return null;
  localDb.interviews[idx] = { ...localDb.interviews[idx], ...patch, updatedAt: new Date().toISOString() };
  saveLocalDb();
  return toPlain(localDb.interviews[idx]);
}

async function listInterviewsByUser(userId) {
  if (useMongo) return (await Interview.find({ userId }).sort({ createdAt: -1 })).map(toPlain);
  return localDb.interviews
    .filter((i) => String(i.userId) === String(userId))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .map(toPlain);
}

async function listAllInterviews() {
  if (useMongo) return (await Interview.find().sort({ createdAt: -1 })).map(toPlain);
  return [...localDb.interviews].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).map(toPlain);
}

async function deleteInterview(id, userId) {
  if (useMongo) {
    if (!mongoose.isValidObjectId(id)) return false;
    const res = await Interview.findOneAndDelete({ _id: id, userId });
    if (!res) return false;
    await InterviewQuestion.deleteMany({ interviewId: id });
    await InterviewFeedback.deleteMany({ interviewId: id });
    return true;
  }
  const before = localDb.interviews.length;
  localDb.interviews = localDb.interviews.filter((i) => !(i._id === String(id) && String(i.userId) === String(userId)));
  if (localDb.interviews.length === before) return false;
  localDb.interviewQuestions = localDb.interviewQuestions.filter((q) => String(q.interviewId) !== String(id));
  localDb.interviewFeedbacks = localDb.interviewFeedbacks.filter((f) => String(f.interviewId) !== String(id));
  saveLocalDb();
  return true;
}

async function createInterviewQuestion(data) {
  if (useMongo) return toPlain(await InterviewQuestion.create(data));
  const doc = {
    _id: newId(),
    userAnswer: '',
    transcriptUsed: false,
    answeredAt: null,
    evaluation: {
      technicalAccuracy: null,
      communicationQuality: null,
      relevance: null,
      problemSolving: null,
      measurableClarity: null,
      feedback: '',
      improvedAnswer: '',
      strengths: [],
      gaps: []
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...data
  };
  localDb.interviewQuestions.push(doc);
  saveLocalDb();
  return toPlain(doc);
}

async function listQuestionsForInterview(interviewId) {
  if (useMongo) return (await InterviewQuestion.find({ interviewId }).sort({ order: 1 })).map(toPlain);
  return localDb.interviewQuestions
    .filter((q) => String(q.interviewId) === String(interviewId))
    .sort((a, b) => a.order - b.order)
    .map(toPlain);
}

async function updateInterviewQuestion(id, patch) {
  if (useMongo) {
    if (!mongoose.isValidObjectId(id)) return null;
    return toPlain(await InterviewQuestion.findByIdAndUpdate(id, patch, { new: true }));
  }
  const idx = localDb.interviewQuestions.findIndex((q) => q._id === String(id));
  if (idx === -1) return null;
  localDb.interviewQuestions[idx] = {
    ...localDb.interviewQuestions[idx],
    ...patch,
    updatedAt: new Date().toISOString()
  };
  saveLocalDb();
  return toPlain(localDb.interviewQuestions[idx]);
}

async function createInterviewFeedback(data) {
  if (useMongo) {
    return toPlain(
      await InterviewFeedback.findOneAndUpdate(
        { interviewId: data.interviewId },
        data,
        { upsert: true, new: true, setDefaultsOnInsert: true }
      )
    );
  }
  const existingIdx = localDb.interviewFeedbacks.findIndex((f) => String(f.interviewId) === String(data.interviewId));
  const doc = { _id: existingIdx >= 0 ? localDb.interviewFeedbacks[existingIdx]._id : newId(), createdAt: data.createdAt || new Date().toISOString(), ...data };
  if (existingIdx >= 0) localDb.interviewFeedbacks[existingIdx] = doc;
  else localDb.interviewFeedbacks.unshift(doc);
  saveLocalDb();
  return toPlain(doc);
}

async function findFeedbackByInterview(interviewId) {
  if (useMongo) return toPlain(await InterviewFeedback.findOne({ interviewId }));
  return toPlain(localDb.interviewFeedbacks.find((f) => String(f.interviewId) === String(interviewId)) || null);
}

async function listFeedbacksByUser(userId) {
  if (useMongo) return (await InterviewFeedback.find({ userId }).sort({ createdAt: -1 })).map(toPlain);
  return localDb.interviewFeedbacks
    .filter((f) => String(f.userId) === String(userId))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .map(toPlain);
}

// ─── Question Bank & Bookmarks ───────────────────────────────────────────────
async function listQuestionBank({ topic, difficulty, search } = {}) {
  let items;
  if (useMongo) {
    const query = {};
    if (topic && topic !== 'All') query.topic = topic;
    if (difficulty && difficulty !== 'All') query.difficulty = difficulty;
    items = (await QuestionBank.find(query).sort({ createdAt: -1 })).map(toPlain);
  } else {
    items = localDb.questionBank.filter((q) => {
      if (topic && topic !== 'All' && q.topic !== topic) return false;
      if (difficulty && difficulty !== 'All' && q.difficulty !== difficulty) return false;
      return true;
    });
  }

  if (search && search.trim()) {
    const needle = search.trim().toLowerCase();
    items = items.filter(
      (q) =>
        q.question.toLowerCase().includes(needle) ||
        q.topic.toLowerCase().includes(needle) ||
        q.explanation.toLowerCase().includes(needle) ||
        (q.tags || []).some((t) => t.toLowerCase().includes(needle))
    );
  }
  return items;
}

async function findQuestionBankById(id) {
  if (useMongo) {
    if (!mongoose.isValidObjectId(id)) return null;
    return toPlain(await QuestionBank.findById(id));
  }
  return toPlain(localDb.questionBank.find((q) => q._id === String(id)) || null);
}

async function createQuestionBankItem(data) {
  if (useMongo) return toPlain(await QuestionBank.create(data));
  const doc = { _id: newId(), tags: [], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), ...data };
  localDb.questionBank.unshift(doc);
  saveLocalDb();
  return toPlain(doc);
}

async function updateQuestionBankItem(id, patch) {
  if (useMongo) {
    if (!mongoose.isValidObjectId(id)) return null;
    return toPlain(await QuestionBank.findByIdAndUpdate(id, patch, { new: true, runValidators: true }));
  }
  const idx = localDb.questionBank.findIndex((q) => q._id === String(id));
  if (idx === -1) return null;
  localDb.questionBank[idx] = { ...localDb.questionBank[idx], ...patch, updatedAt: new Date().toISOString() };
  saveLocalDb();
  return toPlain(localDb.questionBank[idx]);
}

async function deleteQuestionBankItem(id) {
  if (useMongo) {
    if (!mongoose.isValidObjectId(id)) return false;
    const res = await QuestionBank.findByIdAndDelete(id);
    if (!res) return false;
    await Bookmark.deleteMany({ questionId: id });
    return true;
  }
  const before = localDb.questionBank.length;
  localDb.questionBank = localDb.questionBank.filter((q) => q._id !== String(id));
  localDb.bookmarks = localDb.bookmarks.filter((b) => String(b.questionId) !== String(id));
  saveLocalDb();
  return localDb.questionBank.length < before;
}

async function listUserBookmarks(userId) {
  if (useMongo) return (await Bookmark.find({ userId })).map(toPlain);
  return localDb.bookmarks.filter((b) => String(b.userId) === String(userId)).map(toPlain);
}

async function toggleBookmark(userId, questionId, mode = 'bookmark') {
  if (useMongo) {
    let bm = await Bookmark.findOne({ userId, questionId });
    if (!bm) {
      bm = await Bookmark.create({
        userId,
        questionId,
        bookmarked: mode === 'bookmark',
        completed: mode === 'complete'
      });
      return toPlain(bm);
    }
    if (mode === 'bookmark') bm.bookmarked = !bm.bookmarked;
    if (mode === 'complete') bm.completed = !bm.completed;
    await bm.save();
    return toPlain(bm);
  }

  let bm = localDb.bookmarks.find((b) => String(b.userId) === String(userId) && String(b.questionId) === String(questionId));
  if (!bm) {
    bm = {
      _id: newId(),
      userId: String(userId),
      questionId: String(questionId),
      bookmarked: mode === 'bookmark',
      completed: mode === 'complete',
      createdAt: new Date().toISOString()
    };
    localDb.bookmarks.push(bm);
  } else {
    if (mode === 'bookmark') bm.bookmarked = !bm.bookmarked;
    if (mode === 'complete') bm.completed = !bm.completed;
  }
  saveLocalDb();
  return toPlain(bm);
}

// ─── Admin Logs ──────────────────────────────────────────────────────────────
async function logAdminEvent(entry) {
  if (useMongo) return toPlain(await AdminLog.create(entry));
  const doc = { _id: newId(), createdAt: new Date().toISOString(), ...entry };
  localDb.adminLogs.unshift(doc);
  if (localDb.adminLogs.length > 500) localDb.adminLogs = localDb.adminLogs.slice(0, 500);
  saveLocalDb();
  return toPlain(doc);
}

async function listAdminLogs(limit = 50) {
  if (useMongo) return (await AdminLog.find().sort({ createdAt: -1 }).limit(limit)).map(toPlain);
  return localDb.adminLogs.slice(0, limit).map(toPlain);
}

function hashResetToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

module.exports = {
  initStore,
  isMongoReady,
  findUserByEmail,
  findUserById,
  createUser,
  updateUser,
  listUsers,
  deleteUser,
  createResume,
  listResumesByUser,
  findResumeById,
  deleteResume,
  createInterview,
  findInterviewById,
  updateInterview,
  listInterviewsByUser,
  listAllInterviews,
  deleteInterview,
  createInterviewQuestion,
  listQuestionsForInterview,
  updateInterviewQuestion,
  createInterviewFeedback,
  findFeedbackByInterview,
  listFeedbacksByUser,
  listQuestionBank,
  findQuestionBankById,
  createQuestionBankItem,
  updateQuestionBankItem,
  deleteQuestionBankItem,
  listUserBookmarks,
  toggleBookmark,
  logAdminEvent,
  listAdminLogs,
  hashResetToken
};
