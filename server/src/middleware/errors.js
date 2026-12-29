export function notFound(req, res) {
  res.status(404).json({ error: 'Not found' });
}

// Express knows this is an error handler because it takes four arguments.
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  const status = err.status ?? 500;
  if (status >= 500) console.error(err);

  // Hide the details of server errors, because they can reveal private information.
  res.status(status).json({
    error: status >= 500 ? 'Something went wrong' : err.message,
  });
}
