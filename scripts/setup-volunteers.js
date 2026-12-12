import { readFile } from 'node:fs/promises';
import db from '../src/models/db.js';
try {
    await db.query(await readFile(new URL('../src/volunteer-schema.sql', import.meta.url), 'utf8'));
    console.log('Volunteer signup table is ready.');
} finally {
    await (db.end ? db.end() : db.close());
}
