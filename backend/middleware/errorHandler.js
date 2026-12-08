'use strict';

function notFoundHandler(req, res) {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
}

function errorHandler(err, _req, res, _next) {
  if (err && err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ error: 'Uploaded file exceeds the 5MB size limit.' });
  }
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ error: 'Malformed JSON request body.' });
  }
  const status = err.status || 500;
  console.error('[interviewiq-api]', err.message);
  res.status(status).json({ error: err.message || 'Internal server error.' });
}

module.exports = { notFoundHandler, errorHandler };
