export class AppError extends Error {
  constructor(
    public statusCode: number,
    message: string,
    public code: string = "APP_ERROR"
  ) {
    super(message);
    this.name = "AppError";
  }
}

export const badRequest = (msg: string, code = "BAD_REQUEST") => new AppError(400, msg, code);
export const unauthorized = (msg = "Unauthorized", code = "UNAUTHORIZED") => new AppError(401, msg, code);
export const forbidden = (msg = "Forbidden", code = "FORBIDDEN") => new AppError(403, msg, code);
export const notFound = (msg = "Not found", code = "NOT_FOUND") => new AppError(404, msg, code);
export const conflict = (msg: string, code = "CONFLICT") => new AppError(409, msg, code);
