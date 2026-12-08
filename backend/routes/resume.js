'use strict';
const express = require('express');
const multer = require('multer');
const pdfParse = require('pdf-parse');
const { authenticate } = require('../middleware/auth');
const {
  createResume,
  listResumesByUser,
  findResumeById,
  deleteResume
} = require('../lib/store');
const { analyzeResumeText } = require('../services/aiService');

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === 'application/pdf' || file.originalname.toLowerCase().endsWith('.pdf')) {
      return cb(null, true);
    }
    const err = new Error('Only PDF files are allowed.');
    err.status = 400;
    cb(err);
  }
});

// POST /api/resume/upload
router.post('/upload', authenticate, upload.single('resume'), async (req, res, next) => {
  try {
    const targetRole = (req.body?.targetRole || req.user.targetRole || 'Full Stack Developer').trim();
    let extractedText = '';
    let fileName = 'pasted-resume.txt';
    let fileSize = 0;

    if (req.file) {
      fileName = req.file.originalname;
      fileSize = req.file.size;
      try {
        const parsed = await pdfParse(req.file.buffer);
        extractedText = (parsed.text || '').trim();
      } catch (_) {
        // Fallback plain-text scan for malformed PDFs
        extractedText = req.file.buffer.toString('utf8').replace(/[^\x20-\x7E\r\n]/g, ' ').trim();
      }
      if (extractedText.length < 25) {
        return res.status(400).json({
          error: 'Could not extract readable text from this PDF. Please upload a text-based PDF (not a scanned image).'
        });
      }
    } else if (req.body?.resumeText && String(req.body.resumeText).trim().length >= 30) {
      extractedText = String(req.body.resumeText).trim();
      fileName = 'direct-text-resume.pdf';
      fileSize = Buffer.byteLength(extractedText, 'utf8');
    } else {
      return res.status(400).json({ error: 'Please upload a PDF file under field "resume".' });
    }

    const analysis = await analyzeResumeText(extractedText, targetRole, req.user._id);
    const saved = await createResume({
      userId: req.user._id,
      fileName,
      fileSize,
      mimeType: 'application/pdf',
      extractedText: extractedText.slice(0, 15000),
      targetRole,
      analysis
    });

    res.status(201).json({ resume: saved });
  } catch (err) {
    next(err);
  }
});

// GET /api/resume
router.get('/', authenticate, async (req, res, next) => {
  try {
    const resumes = await listResumesByUser(req.user._id);
    res.json({ resumes });
  } catch (err) {
    next(err);
  }
});

// GET /api/resume/:id/analysis
router.get('/:id/analysis', authenticate, async (req, res, next) => {
  try {
    const resume = await findResumeById(req.params.id);
    if (!resume || String(resume.userId) !== String(req.user._id)) {
      return res.status(404).json({ error: 'Resume analysis not found.' });
    }
    res.json({ resume });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/resume/:id
router.delete('/:id', authenticate, async (req, res, next) => {
  try {
    const removed = await deleteResume(req.params.id, req.user._id);
    if (!removed) {
      return res.status(404).json({ error: 'Resume not found.' });
    }
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

module.exports = router;
