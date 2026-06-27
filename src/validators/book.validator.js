const Joi = require('joi');

/**
 * Validate create book request
 */
const createBookSchema = Joi.object({
  title: Joi.string().min(1).max(500).trim().required().messages({
    'string.min': 'Title cannot be empty.',
    'string.max': 'Title must not exceed 500 characters.',
    'any.required': 'Book title is required.',
  }),
  author: Joi.string().min(2).max(255).trim().required().messages({
    'string.min': 'Author name must be at least 2 characters long.',
    'string.max': 'Author name must not exceed 255 characters.',
    'any.required': 'Author name is required.',
  }),
  isbn: Joi.string().min(10).max(20).trim().required().messages({
    'string.min': 'ISBN must be at least 10 characters.',
    'string.max': 'ISBN must not exceed 20 characters.',
    'any.required': 'ISBN is required.',
  }),
  category: Joi.string().min(2).max(100).trim().required().messages({
    'string.min': 'Category must be at least 2 characters.',
    'string.max': 'Category must not exceed 100 characters.',
    'any.required': 'Category is required.',
  }),
  quantity: Joi.number().integer().min(1).required().messages({
    'number.base': 'Quantity must be a number.',
    'number.integer': 'Quantity must be a whole number.',
    'number.min': 'Quantity must be at least 1.',
    'any.required': 'Quantity is required.',
  }),
});

/**
 * Validate update book request (all fields optional)
 */
const updateBookSchema = Joi.object({
  title: Joi.string().min(1).max(500).trim().optional(),
  author: Joi.string().min(2).max(255).trim().optional(),
  isbn: Joi.string().min(10).max(20).trim().optional(),
  category: Joi.string().min(2).max(100).trim().optional(),
  quantity: Joi.number().integer().min(0).optional().messages({
    'number.min': 'Quantity cannot be negative.',
  }),
}).min(1).messages({
  'object.min': 'At least one field is required to update.',
});

/**
 * Generic validation middleware factory
 */
const validate = (schema) => (req, res, next) => {
  const { error, value } = schema.validate(req.body, { abortEarly: false });

  if (error) {
    const messages = error.details.map((d) => d.message);
    return res.status(422).json({
      success: false,
      message: 'Validation failed.',
      errors: messages,
    });
  }

  req.body = value;
  next();
};

module.exports = {
  validateCreateBook: validate(createBookSchema),
  validateUpdateBook: validate(updateBookSchema),
};
