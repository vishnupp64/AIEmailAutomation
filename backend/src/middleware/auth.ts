import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from '../utils/errors.js';

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, '');
  if (!token) return next(new AppError(401, 'Authentication required'));
  try { req.user = jwt.verify(token, env.JWT_SECRET) as { id: string; email: string }; next(); }
  catch { next(new AppError(401, 'Invalid or expired token')); }
}
