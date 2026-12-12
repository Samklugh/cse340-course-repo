import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import db from '../src/models/db.js';
const port = 3127;
const child = spawn(process.execPath, ['--env-file=.env', 'server.js'], {
    env: { ...process.env, PORT: String(port), NODE_ENV: 'development', ENABLE_SQL_LOGGING: 'false' }, stdio: 'ignore'
});
const base = `http://localhost:${port}`;
const email = `auth-test-${Date.now()}@example.com`;
async function request(path, data, cookie) {
    return fetch(base + path, { method: data ? 'POST' : 'GET', redirect: 'manual',
        headers: { ...(data ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}), ...(cookie ? { Cookie: cookie } : {}) },
        body: data ? new URLSearchParams(data) : undefined });
}
try {
    for (let i = 0; i < 40; i++) {
        try { await request('/login'); break; } catch { await new Promise(resolve => setTimeout(resolve, 250)); }
    }
    let response = await request('/users');
    assert.equal(response.headers.get('location'), '/login');
    response = await request('/login', { email: 'admin@example.com', password: 'cse340!' });
    assert.equal(response.headers.get('location'), '/dashboard');
    const adminCookie = response.headers.get('set-cookie').split(';')[0];
    response = await request('/users', null, adminCookie);
    assert.equal(response.status, 200);
    assert.match(await response.text(), /admin@example.com/);
    response = await request('/register', { name: 'Authorization Test', email, password: 'test-password-123', role: 'admin' });
    assert.equal(response.headers.get('location'), '/login');
    response = await request('/login', { email, password: 'test-password-123' });
    const userCookie = response.headers.get('set-cookie').split(';')[0];
    response = await request('/dashboard', null, userCookie);
    assert.doesNotMatch(await response.text(), /href="\/users"/);
    response = await request('/users', null, userCookie);
    assert.equal(response.headers.get('location'), '/dashboard');
    response = await request('/dashboard', null, userCookie);
    assert.match(await response.text(), /Administrator access is required/);
    response = await request('/new-project', { title: 'Unauthorized' }, userCookie);
    assert.equal(response.headers.get('location'), '/dashboard');
    response = await request('/logout', {}, userCookie);
    assert.equal(response.headers.get('location'), '/login');
    response = await request('/dashboard', null, userCookie);
    assert.equal(response.headers.get('location'), '/login');
    console.log('HTTP checks passed: admin login/list, registration role enforcement, ordinary-user redirects, flash message, protected POST, logout and invalidated session.');
} finally {
    child.kill();
    await db.query(`DELETE FROM app_session WHERE data->>'userId' IN (SELECT user_id::text FROM app_user WHERE email = $1 OR email = 'admin@example.com')`, [email]);
    await db.query('DELETE FROM app_user WHERE email = $1', [email]);
    await (db.end ? db.end() : db.close());
}
