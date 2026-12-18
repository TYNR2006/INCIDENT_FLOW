import { ApiError } from '../utils/ApiError.js';

/**
 * Validates req[property] against a Zod schema and replaces it with parsed data.
 */
export const validate = (schema, property = 'body') => {
  return (req, _res, next) => {
    const result = schema.safeParse(req[property]);
    if (!result.success) {
      const errors = result.error.issues.map((issue) => ({
        field: issue.path.join('.') || property,
        message: issue.message,
      }));
      return next(new ApiError(400, errors[0]?.message || 'Invalid request data', errors));
    }
    req[property] = result.data;
    return next();
  };
};
