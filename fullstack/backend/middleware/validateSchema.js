/**
 * validateSchema.js
 * Middleware validasi request body berbasis Joi untuk keandalan REST API Express.
 */

function validateBody(schema) {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body || {}, {
      abortEarly: false,
      stripUnknown: true,
    });
    if (error) {
      return res.status(400).json({
        success: false,
        error: 'VALIDATION_ERROR',
        message: error.details.map((d) => d.message).join('; '),
        details: error.details.map((d) => ({ field: d.path.join('.'), message: d.message })),
      });
    }
    req.body = value;
    next();
  };
}

module.exports = { validateBody };
