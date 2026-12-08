'use strict';
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { initStore, isMongoReady } = require('./lib/store');
const { getAiStatus } = require('./services/aiService');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const authRoutes = require('./routes/auth');
const resumeRoutes = require('./routes/resume');
const interviewRoutes = require('./routes/interviews');
const questionRoutes = require('./routes/questions');
const dashboardRoutes = require('./routes/dashboard');
const codingRoutes = require('./routes/coding');
const adminRoutes = require('./routes/admin');

function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

  const allowedOrigin = process.env.CLIENT_ORIGIN || 'http://localhost:5601';
  app.use(
    cors({
      origin: (origin, cb) => {
        if (!origin || origin === allowedOrigin || origin.startsWith('http://localhost:')) {
          return cb(null, true);
        }
        cb(new Error('CORS policy rejected this origin.'));
      },
      credentials: true
    })
  );

  app.use(express.json({ limit: '512kb' }));

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many auth attempts. Please try again later.' }
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'INTERVIEWIQ API',
      database: isMongoReady() ? 'mongodb' : 'local-json-fallback',
      ai: getAiStatus(),
      timestamp: new Date().toISOString()
    });
  });

  app.use('/api/auth', authLimiter, authRoutes);
  app.use('/api/resume', resumeRoutes);
  app.use('/api/interviews', interviewRoutes);
  app.use('/api/questions', questionRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/coding', codingRoutes);
  app.use('/api/admin', adminRoutes);

  app.use('/api', notFoundHandler);
  app.use(errorHandler);

  return app;
}

if (require.main === module) {
  const PORT = process.env.PORT || 5600;
  initStore().then(() => {
    const app = createApp();
    app.listen(PORT, () => {
      console.log(`🚀 INTERVIEWIQ Backend running → http://localhost:${PORT}`);
    });
  });
}

module.exports = { createApp, initStore };
