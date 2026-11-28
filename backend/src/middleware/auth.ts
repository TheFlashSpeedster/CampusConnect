import { Request, Response, NextFunction } from 'express';
import { verifyToken } from '../utils/jwt.js';
import { getDb } from '../db/connection.js';
import { UserRole } from '../types/index.js';
import { sendError } from '../utils/response.js';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: UserRole;
    fullName?: string;
  };
}

export function authenticateToken(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  let token: string | undefined;

  // Check Authorization header: Bearer <token>
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.substring(7);
  } else if (req.cookies && req.cookies.campusconnect_token) {
    // Check HTTP-only cookie
    token = req.cookies.campusconnect_token;
  }

  if (!token) {
    sendError(res, 'Authentication required', 401, 'UNAUTHORIZED');
    return;
  }

  const payload = verifyToken(token);
  if (!payload) {
    sendError(res, 'Invalid or expired session token', 401, 'INVALID_TOKEN');
    return;
  }

  // Verify user still exists in database and fetch full name
  const db = getDb();
  const user = db.prepare(`
    SELECT u.id, u.email, u.role, u.is_verified, p.full_name
    FROM users u
    LEFT JOIN user_profiles p ON u.id = p.user_id
    WHERE u.id = ?
  `).get(payload.userId) as { id: string; email: string; role: UserRole; is_verified: number; full_name?: string } | undefined;

  if (!user) {
    sendError(res, 'User account no longer exists', 401, 'USER_NOT_FOUND');
    return;
  }

  req.user = {
    id: user.id,
    email: user.email,
    role: user.role,
    fullName: user.full_name,
  };

  next();
}

export function optionalAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): void {
  let token: string | undefined;
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.substring(7);
  } else if (req.cookies && req.cookies.campusconnect_token) {
    token = req.cookies.campusconnect_token;
  }

  if (token) {
    const payload = verifyToken(token);
    if (payload) {
      const db = getDb();
      const user = db.prepare(`
        SELECT u.id, u.email, u.role, p.full_name
        FROM users u
        LEFT JOIN user_profiles p ON u.id = p.user_id
        WHERE u.id = ?
      `).get(payload.userId) as { id: string; email: string; role: UserRole; full_name?: string } | undefined;

      if (user) {
        req.user = {
          id: user.id,
          email: user.email,
          role: user.role,
          fullName: user.full_name,
        };
      }
    }
  }

  next();
}

export function requireRoles(...allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      sendError(res, 'Authentication required', 401, 'UNAUTHORIZED');
      return;
    }

    if (req.user.role === 'super_admin' || allowedRoles.includes(req.user.role)) {
      next();
      return;
    }

    sendError(
      res,
      `Access denied. Role '${req.user.role}' lacks permissions for this action.`,
      403,
      'FORBIDDEN'
    );
  };
}
