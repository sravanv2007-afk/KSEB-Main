function errorHandler(err, _req, res, _next) {
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ error: 'Uploaded image exceeds the 5 MB limit.' });
  }
  if (err.code === 'LIMIT_UNEXPECTED_FILE') {
    return res.status(400).json({ error: 'Unexpected file field. Use "photo".' });
  }

  const status = err.status || (err.type === 'entity.parse.failed' ? 400 : 500);
  if (status >= 500) {
    console.error('[API Error]', err);
  }

  return res.status(status).json({
    error: status >= 500 ? 'Internal server error.' : err.message || 'Request failed.',
  });
}

function notFoundHandler(req, res) {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
}

module.exports = {
  errorHandler,
  notFoundHandler,
};
