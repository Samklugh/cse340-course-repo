import session from 'express-session';
import db from '../models/db.js';

// Persist sessions across server restarts and multiple Render instances.
export default class PgSessionStore extends session.Store {
    get(sid, callback) {
        db.query('SELECT data FROM app_session WHERE sid = $1 AND expires_at > NOW()', [sid])
            .then(result => callback(null, result.rows[0]?.data || null), callback);
    }
    set(sid, data, callback = () => {}) {
        const expires = data.cookie.expires || new Date(Date.now() + 3600000);
        db.query(`INSERT INTO app_session (sid, data, expires_at) VALUES ($1, $2, $3)
            ON CONFLICT (sid) DO UPDATE SET data = EXCLUDED.data, expires_at = EXCLUDED.expires_at`,
            [sid, JSON.stringify(data), expires]).then(() => callback(), callback);
    }
    destroy(sid, callback = () => {}) {
        db.query('DELETE FROM app_session WHERE sid = $1', [sid]).then(() => callback(), callback);
    }
    touch(sid, data, callback = () => {}) {
        db.query('UPDATE app_session SET expires_at = $2 WHERE sid = $1', [sid, data.cookie.expires])
            .then(() => callback(), callback);
    }
}
