import { verifyToken } from '../utils/jwt.js';
import { getDb } from '../db/connection.js';
import { sendError } from '../utils/response.js';
export function authenticateToken(req, res, next) {
    let token;
    // Check Authorization header: Bearer <token>
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
        token = authHeader.substring(7);
    }
    else if (req.cookies && req.cookies.campusconnect_token) {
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
  `).get(payload.userId);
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
export function optionalAuth(req, _res, next) {
    let token;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
        token = authHeader.substring(7);
    }
    else if (req.cookies && req.cookies.campusconnect_token) {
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
      `).get(payload.userId);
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
export function requireRoles(...allowedRoles) {
    return (req, res, next) => {
        if (!req.user) {
            sendError(res, 'Authentication required', 401, 'UNAUTHORIZED');
            return;
        }
        if (req.user.role === 'super_admin' || allowedRoles.includes(req.user.role)) {
            next();
            return;
        }
        sendError(res, `Access denied. Role '${req.user.role}' lacks permissions for this action.`, 403, 'FORBIDDEN');
    };
}
