import { describe, it, expect } from 'vitest';
import { hashPassword, comparePassword } from '../utils/password.js';
import { signToken, verifyToken } from '../utils/jwt.js';

describe('Authentication Utilities', () => {
  it('should securely hash passwords and verify matching passwords', async () => {
    const raw = 'CampusSecure2026!';
    const hashed = await hashPassword(raw);

    expect(hashed).not.toBe(raw);
    const valid = await comparePassword(raw, hashed);
    expect(valid).toBe(true);

    const invalid = await comparePassword('wrongpassword', hashed);
    expect(invalid).toBe(false);
  });

  it('should sign and verify valid JWT tokens', () => {
    const payload = { userId: 'u-123', email: 'test@campus.edu', role: 'student' as const };
    const token = signToken(payload);

    const decoded = verifyToken(token);
    expect(decoded).toBeDefined();
    expect(decoded?.userId).toBe('u-123');
    expect(decoded?.role).toBe('student');
  });

  it('should reject invalid or tampered tokens', () => {
    const decoded = verifyToken('invalid.token.signature');
    expect(decoded).toBeNull();
  });
});
