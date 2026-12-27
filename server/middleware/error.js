export function errorHandler(err, req, res, next) {
  console.error('⚠️ [API Error Handler]:', err);

  // Malformed JSON request payload from express.json()
  if (err.type === 'entity.parse.failed' || (err instanceof SyntaxError && (err.status === 400 || err.statusCode === 400))) {
    return res.status(400).json({
      success: false,
      message: 'Malformed JSON request body.',
    });
  }

  // Oversized request body from express.json() / urlencoded()
  if (err.type === 'entity.too.large' || err.status === 413 || err.statusCode === 413) {
    return res.status(413).json({
      success: false,
      message: 'Request payload is too large.',
    });
  }

  // Mongoose bad ObjectId / BSON format
  if (err.name === 'CastError' || err.name === 'BSONError') {
    const message = `Resource not found with id of ${err.value ?? 'unknown'}`;
    return res.status(404).json({ success: false, message });
  }

  // Mongoose duplicate key
  if (err.code === 11000) {
    const message = 'Duplicate field value entered. Record already exists.';
    return res.status(409).json({ success: false, message });
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const message = Object.values(err.errors)
      .map((val) => val.message)
      .join(', ');
    return res.status(400).json({ success: false, message });
  }

  // Transient database connectivity / selection timeout failures
  if (
    err.name === 'MongoNetworkError' ||
    err.name === 'MongoServerSelectionError' ||
    err.name === 'MongoNotConnectedError'
  ) {
    return res.status(503).json({
      success: false,
      message: 'Database connection is temporarily unavailable. Please retry in a moment.',
    });
  }

  const rawStatus = Number(err.statusCode || err.status);
  const statusCode = Number.isInteger(rawStatus) && rawStatus >= 400 && rawStatus < 600 ? rawStatus : 500;

  res.status(statusCode).json({
    success: false,
    message:
      statusCode === 500 && process.env.NODE_ENV === 'production'
        ? 'Internal Server Error'
        : err.message || 'Internal Server Error',
  });
}
