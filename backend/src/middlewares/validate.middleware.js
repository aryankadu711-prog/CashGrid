import { HttpError } from './error.middleware.js';

// Checks req.body against a Zod schema before the controller runs.
// Anything the schema doesn't list is dropped, so nobody can send extra
// fields such as cashPaise.
export function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      const fields = {};
      for (const issue of result.error.issues) {
        fields[issue.path[0] ?? 'form'] ??= issue.message;
      }
      throw new HttpError(400, 'Please check the form', fields);
    }

    req.body = result.data;
    next();
  };
}
