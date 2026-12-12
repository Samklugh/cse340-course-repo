import { readFile } from 'node:fs/promises';
import db from '../src/models/db.js';
import { hashPassword } from '../src/models/passwords.js';
try {
    await db.query(await readFile(new URL('../src/auth-schema.sql', import.meta.url), 'utf8'));
    await db.query(`INSERT INTO app_user (name, email, password_hash, role)
        VALUES ($1, $2, $3, 'admin') ON CONFLICT (email) DO UPDATE
        SET role = 'admin', password_hash = EXCLUDED.password_hash`,
        ['Course Administrator', 'admin@example.com', await hashPassword('cse340!')]);
    console.log('Authentication schema and grader admin account are ready.');
} finally {
    await (db.end ? db.end() : db.close());
}
