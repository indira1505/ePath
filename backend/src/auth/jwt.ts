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

function userIdFromHeader(header: string | undefined): string | undefined {
  const token = header?.startsWith('Bearer ') ? header.slice(7) : '';
  const payload = jwt.verify(token, config.jwtSecret) as jwt.JwtPayload;
  if (!payload.sub) throw new Error('Token without subject');
  return payload.sub;
}

/** Middleware for public routes that show more to logged-in users: sets userId if the token is valid. */
export function optionalAuth(req: AuthedRequest, _res: Response, next: NextFunction): void {
  if (req.headers.authorization) {
    try {
      req.userId = userIdFromHeader(req.headers.authorization);
    } catch {
      /* invalid token: continue as a guest */
    }
  }
  next();
}

/** Middleware for private routes: requires `Authorization: Bearer <token>`. */
export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  try {
    req.userId = userIdFromHeader(req.headers.authorization);
    next();
  } catch {
    res.status(401).json({ error: 'Not authenticated' });
  }
}
