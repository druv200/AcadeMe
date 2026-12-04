export const errorHandler = (err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  const message = err.message || 'Internal server error';

  if (statusCode >= 500) {
    console.error('[Error Pipeline]', err);
  }

  res.status(statusCode).json({
    status: statusCode >= 500 ? 'SERVER_ERROR' : 'ERROR',
    statusCode,
    message,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
  });
};

