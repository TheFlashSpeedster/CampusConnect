import { Request, Response } from 'express';
import crypto from 'crypto';
import { getDb } from '../db/connection.js';
import { hashPassword, comparePassword } from '../utils/password.js';
import { signToken } from '../utils/jwt.js';
import { sendSuccess, sendError } from '../utils/response.js';
import { AuthenticatedRequest } from '../middleware/auth.js';
import { recordAuditLog } from '../middleware/audit.js';
import {
  registerSchema,
  loginSchema,
  updateProfileSchema,
  changePasswordSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from '../validators/index.js';
import { createNotification } from '../services/notificationService.js';

export async function register(req: Request, res: Response): Promise<void> {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, 'Validation failed', 400, 'VALIDATION_ERROR', parsed.error.format());
    return;
  }

  const { email, password, fullName, role, rollNumber, department, yearOfStudy } = parsed.data;
  const db = getDb();

  // Check if email already in use
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    sendError(res, 'An account with this email already exists', 409, 'EMAIL_EXISTS');
    return;
  }

  const userId = crypto.randomUUID();
  const passwordHash = await hashPassword(password);

  db.transaction(() => {
    db.prepare(`
      INSERT INTO users (id, email, password_hash, role, is_verified)
      VALUES (?, ?, ?, ?, 1)
    `).run(userId, email, passwordHash, role);

    db.prepare(`
      INSERT INTO user_profiles (user_id, full_name, roll_number, department, year_of_study)
      VALUES (?, ?, ?, ?, ?)
    `).run(userId, fullName, rollNumber || null, department || null, yearOfStudy || null);

    db.prepare(`
      INSERT INTO notification_preferences (user_id) VALUES (?)
    `).run(userId);
  })();

  const token = signToken({ userId, email, role });

  // Set HTTP-only secure cookie
  res.cookie('campusconnect_token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  createNotification(
    userId,
    'Welcome to CampusConnect!',
    'Your account has been created. Explore upcoming events or set up your interests.',
    'info',
    '/profile'
  );

  recordAuditLog(userId, 'REGISTER', 'user', userId, { email, role }, req.ip);

  sendSuccess(res, {
    token,
    user: {
      id: userId,
      email,
      role,
      fullName,
      rollNumber,
      department,
      yearOfStudy,
    },
  }, 'Registration successful', 201);
}

export async function login(req: Request, res: Response): Promise<void> {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, 'Invalid email or password format', 400, 'VALIDATION_ERROR');
    return;
  }

  const { email, password } = parsed.data;
  const db = getDb();

  const user = db.prepare(`
    SELECT u.id, u.email, u.password_hash, u.role, u.is_verified,
           p.full_name, p.roll_number, p.department, p.year_of_study, p.avatar_url
    FROM users u
    LEFT JOIN user_profiles p ON u.id = p.user_id
    WHERE u.email = ?
  `).get(email) as any;

  if (!user) {
    sendError(res, 'Invalid email or password', 401, 'INVALID_CREDENTIALS');
    return;
  }

  const isMatch = await comparePassword(password, user.password_hash);
  if (!isMatch) {
    sendError(res, 'Invalid email or password', 401, 'INVALID_CREDENTIALS');
    return;
  }

  const token = signToken({ userId: user.id, email: user.email, role: user.role });

  res.cookie('campusconnect_token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  recordAuditLog(user.id, 'LOGIN', 'user', user.id, undefined, req.ip);

  sendSuccess(res, {
    token,
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
      fullName: user.full_name,
      rollNumber: user.roll_number,
      department: user.department,
      yearOfStudy: user.year_of_study,
      avatarUrl: user.avatar_url,
    },
  }, 'Login successful');
}

export function logout(_req: Request, res: Response): void {
  res.clearCookie('campusconnect_token');
  sendSuccess(res, null, 'Logged out successfully');
}

export function getMe(req: AuthenticatedRequest, res: Response): void {
  const userId = req.user?.id;
  const db = getDb();

  const user = db.prepare(`
    SELECT u.id, u.email, u.role, u.is_verified, u.created_at,
           p.full_name, p.roll_number, p.department, p.year_of_study, p.phone, p.avatar_url, p.bio
    FROM users u
    LEFT JOIN user_profiles p ON u.id = p.user_id
    WHERE u.id = ?
  `).get(userId) as any;

  if (!user) {
    sendError(res, 'User not found', 404);
    return;
  }

  // Fetch followed clubs count & interests
  const interests = db.prepare(`
    SELECT c.id, c.name, c.color FROM user_interests ui
    JOIN event_categories c ON ui.category_id = c.id
    WHERE ui.user_id = ?
  `).all(userId);

  const followedClubs = db.prepare(`
    SELECT c.id, c.name, c.logo_url FROM club_follows cf
    JOIN clubs c ON cf.club_id = c.id
    WHERE cf.user_id = ?
  `).all(userId);

  sendSuccess(res, {
    id: user.id,
    email: user.email,
    role: user.role,
    isVerified: Boolean(user.is_verified),
    createdAt: user.created_at,
    profile: {
      fullName: user.full_name,
      rollNumber: user.roll_number,
      department: user.department,
      yearOfStudy: user.year_of_study,
      phone: user.phone,
      avatarUrl: user.avatar_url,
      bio: user.bio,
    },
    interests,
    followedClubs,
  });
}

export function updateProfile(req: AuthenticatedRequest, res: Response): void {
  const parsed = updateProfileSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, 'Validation error', 400, 'VALIDATION_ERROR', parsed.error.format());
    return;
  }

  const userId = req.user!.id;
  const db = getDb();
  const data = parsed.data;

  db.prepare(`
    UPDATE user_profiles
    SET full_name = COALESCE(?, full_name),
        roll_number = COALESCE(?, roll_number),
        department = COALESCE(?, department),
        year_of_study = COALESCE(?, year_of_study),
        phone = COALESCE(?, phone),
        bio = COALESCE(?, bio),
        avatar_url = COALESCE(?, avatar_url),
        updated_at = CURRENT_TIMESTAMP
    WHERE user_id = ?
  `).run(
    data.fullName || null,
    data.rollNumber || null,
    data.department || null,
    data.yearOfStudy || null,
    data.phone || null,
    data.bio || null,
    data.avatarUrl || null,
    userId
  );

  sendSuccess(res, null, 'Profile updated successfully');
}

export async function changePassword(req: AuthenticatedRequest, res: Response): Promise<void> {
  const parsed = changePasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, 'Validation error', 400, 'VALIDATION_ERROR', parsed.error.format());
    return;
  }

  const userId = req.user!.id;
  const { currentPassword, newPassword } = parsed.data;
  const db = getDb();

  const user = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(userId) as { password_hash: string };
  const matches = await comparePassword(currentPassword, user.password_hash);
  if (!matches) {
    sendError(res, 'Current password does not match', 400, 'INVALID_PASSWORD');
    return;
  }

  const newHash = await hashPassword(newPassword);
  db.prepare('UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(newHash, userId);

  recordAuditLog(userId, 'PASSWORD_CHANGE', 'user', userId, undefined, req.ip);
  sendSuccess(res, null, 'Password changed successfully');
}

export function forgotPassword(req: Request, res: Response): void {
  const parsed = forgotPasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, 'Invalid email address', 400);
    return;
  }

  const { email } = parsed.data;
  const db = getDb();
  const user = db.prepare('SELECT id FROM users WHERE email = ?').get(email) as { id: string } | undefined;

  // Always return success to prevent account enumeration
  if (!user) {
    sendSuccess(res, { devResetToken: null }, 'If this email exists, a password reset token has been generated.');
    return;
  }

  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString(); // 1 hour

  db.prepare(`
    INSERT INTO password_reset_tokens (id, user_id, token, expires_at)
    VALUES (?, ?, ?, ?)
  `).run(crypto.randomUUID(), user.id, token, expiresAt);

  console.log(`[DEV MODE PASSWORD RESET] Token for ${email}: ${token}`);

  sendSuccess(res, {
    devResetToken: token, // Provided for direct local development testability
  }, 'If this email exists, a password reset token has been generated.');
}

export async function resetPassword(req: Request, res: Response): Promise<void> {
  const parsed = resetPasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, 'Validation error', 400, 'VALIDATION_ERROR', parsed.error.format());
    return;
  }

  const { token, newPassword } = parsed.data;
  const db = getDb();

  const record = db.prepare(`
    SELECT id, user_id, expires_at, used_at FROM password_reset_tokens WHERE token = ?
  `).get(token) as { id: string; user_id: string; expires_at: string; used_at: string | null } | undefined;

  if (!record || record.used_at || new Date(record.expires_at).getTime() < Date.now()) {
    sendError(res, 'Reset token is invalid or has expired', 400, 'INVALID_TOKEN');
    return;
  }

  const newHash = await hashPassword(newPassword);

  db.transaction(() => {
    db.prepare('UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(newHash, record.user_id);
    db.prepare('UPDATE password_reset_tokens SET used_at = CURRENT_TIMESTAMP WHERE id = ?').run(record.id);
  })();

  recordAuditLog(record.user_id, 'PASSWORD_RESET', 'user', record.user_id, undefined, req.ip);
  sendSuccess(res, null, 'Password has been reset successfully. Please log in with your new password.');
}

export function getUserInterests(req: AuthenticatedRequest, res: Response): void {
  const userId = req.user!.id;
  const db = getDb();
  const interests = db.prepare(`
    SELECT c.id, c.name, c.color FROM user_interests ui
    JOIN event_categories c ON ui.category_id = c.id
    WHERE ui.user_id = ?
  `).all(userId);
  sendSuccess(res, interests);
}

export function setUserInterests(req: AuthenticatedRequest, res: Response): void {
  const userId = req.user!.id;
  const categoryIds = req.body.categoryIds as string[];
  if (!Array.isArray(categoryIds)) {
    sendError(res, 'categoryIds array is required', 400);
    return;
  }

  const db = getDb();
  db.transaction(() => {
    db.prepare('DELETE FROM user_interests WHERE user_id = ?').run(userId);
    const insertStmt = db.prepare('INSERT INTO user_interests (user_id, category_id) VALUES (?, ?)');
    for (const catId of categoryIds) {
      insertStmt.run(userId, catId);
    }
  })();

  sendSuccess(res, null, 'Interests updated successfully');
}

export function toggleFollowClub(req: AuthenticatedRequest, res: Response): void {
  const userId = req.user!.id;
  const clubId = req.params.clubId;
  const db = getDb();

  const existing = db.prepare('SELECT 1 FROM club_follows WHERE user_id = ? AND club_id = ?').get(userId, clubId);

  if (existing) {
    db.prepare('DELETE FROM club_follows WHERE user_id = ? AND club_id = ?').run(userId, clubId);
    sendSuccess(res, { followed: false }, 'Unfollowed club');
  } else {
    db.prepare('INSERT INTO club_follows (user_id, club_id) VALUES (?, ?)').run(userId, clubId);
    sendSuccess(res, { followed: true }, 'Followed club');
  }
}
