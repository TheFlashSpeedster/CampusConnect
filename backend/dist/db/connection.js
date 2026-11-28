import path from 'path';
import fs from 'fs';
import { createRequire } from 'module';
import { config } from '../config/env.js';
const require = createRequire(import.meta.url);
let dbInstance = null;
export function getDb() {
    if (dbInstance) {
        return dbInstance;
    }
    // Ensure database directory exists
    const dbDir = path.dirname(config.DB_PATH);
    if (!fs.existsSync(dbDir)) {
        fs.mkdirSync(dbDir, { recursive: true });
    }
    // Ensure uploads directory exists
    if (!fs.existsSync(config.UPLOAD_DIR)) {
        fs.mkdirSync(config.UPLOAD_DIR, { recursive: true });
    }
    // Try loading native better-sqlite3 first (standard in Node 22 / Docker / production)
    let nativeLoaded = false;
    try {
        const BetterSqlite3 = require('better-sqlite3');
        const nativeDb = new BetterSqlite3(config.DB_PATH);
        nativeDb.pragma('foreign_keys = ON');
        nativeDb.pragma('journal_mode = WAL');
        nativeDb.pragma('synchronous = NORMAL');
        nativeDb.pragma('busy_timeout = 5000');
        dbInstance = nativeDb;
        nativeLoaded = true;
    }
    catch (err) {
        // If native better-sqlite3 fails (e.g. ABI mismatch on Node v26+), seamlessly fall back to built-in node:sqlite
        if (err.code === 'ERR_DLOPEN_FAILED' || err.message?.includes('bindings')) {
            console.log(`[SQLite Driver] Native better-sqlite3 addon not compiled for Node ${process.version}; seamlessly using high-performance built-in node:sqlite driver.`);
        }
        else {
            console.warn('[SQLite Driver] Falling back to node:sqlite:', err.message);
        }
    }
    if (!nativeLoaded) {
        const { DatabaseSync } = require('node:sqlite');
        const rawDb = new DatabaseSync(config.DB_PATH);
        rawDb.exec('PRAGMA foreign_keys = ON;');
        rawDb.exec('PRAGMA journal_mode = WAL;');
        rawDb.exec('PRAGMA synchronous = NORMAL;');
        rawDb.exec('PRAGMA busy_timeout = 5000;');
        let savepointDepth = 0;
        const normalizeArgs = (args) => {
            const flattened = args.length === 1 && Array.isArray(args[0]) ? args[0] : args;
            return flattened.map((a) => (a === undefined ? null : a));
        };
        dbInstance = {
            prepare(sql) {
                const stmt = rawDb.prepare(sql);
                return {
                    get(...args) {
                        return stmt.get(...normalizeArgs(args));
                    },
                    all(...args) {
                        return stmt.all(...normalizeArgs(args));
                    },
                    run(...args) {
                        return stmt.run(...normalizeArgs(args));
                    },
                };
            },
            exec(sql) {
                rawDb.exec(sql);
            },
            pragma(str) {
                return rawDb.exec(`PRAGMA ${str};`);
            },
            transaction(fn) {
                return (...args) => {
                    savepointDepth++;
                    const spName = `tx_sp_${savepointDepth}`;
                    rawDb.exec(`SAVEPOINT ${spName};`);
                    try {
                        const result = fn(...args);
                        rawDb.exec(`RELEASE ${spName};`);
                        savepointDepth--;
                        return result;
                    }
                    catch (error) {
                        rawDb.exec(`ROLLBACK TO ${spName};`);
                        rawDb.exec(`RELEASE ${spName};`);
                        savepointDepth--;
                        throw error;
                    }
                };
            },
            close() {
                rawDb.close();
            },
        };
    }
    return dbInstance;
}
export function closeDb() {
    if (dbInstance) {
        dbInstance.close();
        dbInstance = null;
    }
}
