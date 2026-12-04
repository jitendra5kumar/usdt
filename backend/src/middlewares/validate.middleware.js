const AppError = require("../utils/AppError");

const validate = (schema) => (req, _res, next) => {
  const result = schema.safeParse({
    body: req.body,
    query: req.query,
    params: req.params,
  });

  if (!result.success) {
    const formattedErrors = result.error.issues.map((issue) => ({
      field: issue.path.slice(1).join(".") || issue.path.join("."),
      message: issue.message,
    }));
    const firstMessage = formattedErrors[0]?.message || "Validation failed";
    return next(new AppError(firstMessage, 400, formattedErrors));
  }

  if (result.data.body) req.body = result.data.body;
  if (result.data.query) req.query = result.data.query;
  if (result.data.params) req.params = result.data.params;

  return next();
};

module.exports = validate;
