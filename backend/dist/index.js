import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import path from 'path';
import { fileURLToPath } from 'url';
import { config } from './config/env.js';
import { runMigrations } from './db/migrate.js';
import { getDb, closeDb } from './db/connection.js';
import apiRoutes from './routes/index.routes.js';
import { errorHandler } from './middleware/errorHandler.js';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();
// Enable CORS
const allowedOrigins = [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    config.FRONTEND_URL,
].filter(Boolean);
app.use(cors({
    origin: (origin, callback) => {
        // Allow requests with no origin (e.g. mobile apps, curl, docker)
        if (!origin || allowedOrigins.includes(origin)) {
            callback(null, true);
        }
        else {
            callback(null, true); // Permissive in dev, or origin
        }
    },
    credentials: true,
}));
app.use(cookieParser());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
// Serve uploaded static files
app.use('/uploads', express.static(config.UPLOAD_DIR));
// Healthcheck endpoint
app.get('/api/health', (_req, res) => {
    try {
        const db = getDb();
        const test = db.prepare('SELECT 1 as alive').get();
        res.json({
            status: 'ok',
            version: '1.0.0',
            database: test?.alive === 1 ? 'connected' : 'unhealthy',
            timestamp: new Date().toISOString(),
            uptime: process.uptime(),
        });
    }
    catch (err) {
        res.status(500).json({ status: 'error', message: err.message });
    }
});
// Mount API routes
app.use('/api', apiRoutes);
// Centralized error handler
app.use(errorHandler);
// Auto-run migrations on startup
try {
    runMigrations();
}
catch (err) {
    console.error('Failed to run database migrations:', err);
}
const server = app.listen(config.PORT, () => {
    console.log(`🚀 CampusConnect API Server listening on port ${config.PORT}`);
    console.log(`📁 Database path: ${config.DB_PATH}`);
    console.log(`📂 Uploads path: ${config.UPLOAD_DIR}`);
});
function gracefulShutdown(signal) {
    console.log(`\nReceived ${signal}. Shutting down gracefully...`);
    server.close(() => {
        closeDb();
        console.log('Database connection closed. Process terminated.');
        process.exit(0);
    });
}
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
export default app;
