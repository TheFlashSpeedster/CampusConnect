import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { getDb, closeDb } from './connection.js';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export function runMigrations() {
    console.log('Running database migrations...');
    const db = getDb();
    // Read schema SQL
    const schemaPath = path.resolve(__dirname, 'schema.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    // Run in transaction
    const runBatch = db.transaction(() => {
        db.exec(schemaSql);
        // Check if initial migration recorded
        const existing = db.prepare('SELECT version FROM schema_migrations WHERE version = ?').get('001_initial_schema');
        if (!existing) {
            db.prepare('INSERT INTO schema_migrations (version) VALUES (?)').run('001_initial_schema');
        }
    });
    runBatch();
    console.log('Database migrations completed successfully.');
}
// Allow direct CLI invocation
if (process.argv[1] === fileURLToPath(import.meta.url)) {
    runMigrations();
    closeDb();
}
