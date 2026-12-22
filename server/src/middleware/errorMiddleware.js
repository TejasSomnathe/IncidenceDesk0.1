const AppError = require('../utils/AppError');

const handleDuplicateKey = (error) => {
  const field = Object.keys(error.keyValue)[0];
  const value = error.keyValue[field];
  return new AppError(`${field} '${value}' already exists`, 409);
};

const handleValidationError = (error) => {
  const messages = Object.values(error.errors).map(e => e.message);
  return new AppError(messages.join('; '), 400);
};

const handleCastError = () => new AppError('Invalid ID format', 400);

const errorHandler = (err, req, res, next) => {
  err.statusCode = err.statusCode || 500;
  err.status = err.status || 'error';

  let error = { ...err };
  error.message = err.message;

  if (err.name === 'MongoServerError' && err.code === 11000) {
    error = handleDuplicateKey(err);
  } else if (err.name === 'ValidationError') {
    error = handleValidationError(err);
  } else if (err.name === 'CastError') {
    error = handleCastError();
  }

  if (process.env.NODE_ENV === 'development') {
    console.error('ERROR:', err);
  }

  res.status(error.statusCode).json({
    error: {
      message: error.message
    }
  });
};

module.exports = errorHandler;
