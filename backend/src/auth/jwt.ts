import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config/index.js';

// The token only carries the user id (`sub`); everything else is read from the DB.
export function signToken(userId: string): string {
  return jwt.sign({}, config.jwtSecret, { subject: userId, expiresIn: config.jwtExpiresIn } as jwt.SignOptions);
}

export interface AuthedRequest extends Request {
  userId?: string;
}

/** Middleware for private routes: requires `Authorization: Bearer <token>`. */
export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  try {
    const payload = jwt.verify(token, config.jwtSecret) as jwt.JwtPayload;
    if (!payload.sub) throw new Error('Token without subject');
    req.userId = payload.sub;
    next();
  } catch {
    res.status(401).json({ error: 'Not authenticated' });
  }
}
