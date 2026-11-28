import dotenv from 'dotenv';
import path from 'path';
dotenv.config();
export const config = {
    NODE_ENV: process.env.NODE_ENV || 'development',
    PORT: parseInt(process.env.PORT || '5001', 10),
    JWT_SECRET: process.env.JWT_SECRET || 'campusconnect-dev-super-secure-jwt-secret-key-2026',
    JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
    DB_PATH: process.env.DB_PATH || path.resolve(process.cwd(), 'data/campusconnect.db'),
    UPLOAD_DIR: process.env.UPLOAD_DIR || path.resolve(process.cwd(), 'data/uploads'),
    FRONTEND_URL: process.env.FRONTEND_URL || 'http://localhost:5173',
    TIMEZONE: process.env.TIMEZONE || 'Asia/Kolkata',
    SMTP_HOST: process.env.SMTP_HOST || '',
    SMTP_PORT: parseInt(process.env.SMTP_PORT || '587', 10),
    SMTP_USER: process.env.SMTP_USER || '',
    SMTP_PASS: process.env.SMTP_PASS || '',
    SMTP_FROM: process.env.SMTP_FROM || 'noreply@campusconnect.internal',
};
