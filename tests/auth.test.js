import test from 'node:test';
import assert from 'node:assert/strict';
import ejs from 'ejs';
import { hashPassword, verifyPassword } from '../src/models/passwords.js';
import { requireLogin, requireRole } from '../src/middleware/auth.js';
const render = (view, currentUser, extra = {}) => ejs.renderFile(`src/views/${view}.ejs`, {
    title: 'Test', volunteerProjects: [], currentUser, flash: () => ({}), NODE_ENV: 'development', ...extra
});
test('password hashes are salted and validate only the correct password', async () => {
    const hash = await hashPassword('cse340!');
    assert.notEqual(hash, await hashPassword('cse340!'));
    assert.equal(await verifyPassword('cse340!', hash), true);
    assert.equal(await verifyPassword('wrong', hash), false);
});
test('guards redirect visitors and ordinary users while permitting admins', () => {
    const messages = [];
    const req = { flash: (...args) => messages.push(args) };
    const res = { redirect: location => { res.location = location; } };
    let passed = false;
    requireLogin(req, res, () => { passed = true; });
    assert.equal(res.location, '/login');
    assert.equal(passed, false);
    req.user = { role: 'user' };
    requireLogin(req, res, () => { passed = true; });
    assert.equal(passed, true);
    passed = false;
    requireRole('admin')(req, res, () => { passed = true; });
    assert.equal(res.location, '/dashboard');
    assert.equal(passed, false);
    assert.match(messages.at(-1)[1], /Administrator/);
    req.user.role = 'admin';
    requireRole('admin')(req, res, () => { passed = true; });
    assert.equal(passed, true);
});
test('dashboard users link is visible only to admins and navigation follows login state', async () => {
    const user = { name: 'Test', email: 'user@example.com', role: 'user' };
    const ordinary = await render('dashboard', user);
    assert.doesNotMatch(ordinary, /href="\/users"/);
    assert.match(ordinary, /Log Out/);
    const admin = await render('dashboard', { ...user, role: 'admin' });
    assert.match(admin, /href="\/users"/);
    const visitor = await render('auth', null, { mode: 'login', errors: [], values: {} });
    assert.match(visitor, /href="\/register"/);
    assert.doesNotMatch(visitor, /Log Out/);
});
test('users list displays every name, email and role and escapes stored HTML', async () => {
    const users = [{ name: '<script>bad</script>', email: 'one@example.com', role: 'user' },
        { name: 'Administrator', email: 'admin@example.com', role: 'admin' }];
    const html = await render('users', users[1], { users });
    for (const user of users) {
        assert.ok(html.includes(user.email));
        assert.ok(html.includes(`<td>${user.role}</td>`));
    }
    assert.match(html, /&lt;script&gt;/);
    assert.doesNotMatch(html, /<script>/);
});
