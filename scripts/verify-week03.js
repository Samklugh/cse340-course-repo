import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { setTimeout } from 'node:timers/promises';
import db from '../src/models/db.js';
import { getAllProjects, getProjectDetails, getProjectsByCategoryId } from '../src/models/projects.js';
import { getCategoryDetails, getCategoriesByProjectId } from '../src/models/categories.js';
import ejs from 'ejs';

// Read-only database checks and HTTP checks against a temporary local server.
const server = spawn(process.execPath, ['server.js'], {
    env: { ...process.env, NODE_ENV: 'production', PORT: '43173' }, stdio: 'ignore'
});
const page = async (path, status = 200) => {
    const response = await fetch(`http://127.0.0.1:43173${path}`);
    assert.equal(response.status, status, path);
    return response.text();
};
const sortedIds = (rows, key) => rows.map(row => row[key]).sort((a, b) => a - b);
try {
    let ready = false;
    for (let attempt = 0; attempt < 50; attempt++) {
        try { await page('/'); ready = true; break; }
        catch { await setTimeout(100); }
    }
    assert.ok(ready, 'Local server starts');
    const { rows: categories } = await db.query('SELECT category_id, name FROM public.category');
    const { rows: projects } = await db.query('SELECT project_id, organization_id FROM public.service_project');
    assert.ok(categories.length && projects.length, 'Seed data exists');
    const categoriesHtml = await page('/categories');
    for (const category of categories) {
        assert.ok(categoriesHtml.includes(`href="/category/${category.category_id}"`));
        assert.equal((await getCategoryDetails(category.category_id)).name, category.name);
        const html = await page(`/category/${category.category_id}`);
        const expected = await db.query('SELECT project_id FROM public.project_category WHERE category_id = $1', [category.category_id]);
        const actual = await getProjectsByCategoryId(category.category_id);
        assert.deepEqual(sortedIds(actual, 'project_id'), sortedIds(expected.rows, 'project_id'));
        for (const project of actual) assert.ok(html.includes(`href="/project/${project.project_id}"`));
    }
    console.log('PASS: category pages, memberships, and project links');
    for (const project of projects) {
        assert.equal((await getProjectDetails(project.project_id)).organization_id, project.organization_id);
        const html = await page(`/project/${project.project_id}`);
        assert.ok(html.includes(`href="/organization/${project.organization_id}"`));
        const tags = await getCategoriesByProjectId(project.project_id);
        const expected = await db.query('SELECT category_id FROM public.project_category WHERE project_id = $1', [project.project_id]);
        assert.deepEqual(sortedIds(tags, 'category_id'), sortedIds(expected.rows, 'category_id'));
        for (const tag of tags) assert.ok(html.includes(`href="/category/${tag.category_id}"`));
    }
    console.log('PASS: every project detail page, partner link, and category tag');
    const upcoming = await getAllProjects();
    const expectedUpcoming = await db.query('SELECT project_id FROM public.service_project WHERE date >= CURRENT_DATE ORDER BY date, project_id LIMIT 5');
    assert.deepEqual(upcoming.map(row => row.project_id), expectedUpcoming.rows.map(row => row.project_id));
    const projectsHtml = await page('/projects');
    for (const project of upcoming) {
        assert.ok(projectsHtml.includes(`href="/project/${project.project_id}"`));
        assert.ok(projectsHtml.includes(`href="/organization/${project.organization_id}"`));
    }
    const { rows: organizations } = await db.query('SELECT organization_id FROM public.organization');
    const organizationsHtml = await page('/organizations');
    for (const organization of organizations) {
        assert.ok(organizationsHtml.includes(`href="/organization/${organization.organization_id}"`));
        const html = await page(`/organization/${organization.organization_id}`);
        for (const project of projects.filter(row => row.organization_id === organization.organization_id)) {
            assert.ok(html.includes(`href="/project/${project.project_id}"`));
        }
    }
    console.log('PASS: upcoming five projects and organization pages');
    for (const resource of ['category', 'project', 'organization']) {
        for (const id of ['abc', '0', '-1', '1.5', '2147483648', '2147483647', '1%27%20OR%201=1']) {
            await page(`/${resource}/${id}`, 404);
        }
    }
    assert.equal(await getCategoryDetails(2147483647), null);
    assert.equal(await getProjectDetails(2147483647), null);
    await page('/missing-page', 404);
    const errorHtml = await page('/test-error', 500);
    assert.ok(!errorHtml.includes('This is a test error'));
    assert.ok(!errorHtml.includes('Error Details (Development Only)'));
    console.log('PASS: invalid/missing IDs, unknown routes, and production 500 privacy');
    const locals = { title: 'Empty state', NODE_ENV: 'production' };
    const emptyCategory = await ejs.renderFile('src/views/category.ejs', {
        ...locals, categoryDetails: { name: '<script>unsafe</script>' }, projects: []
    });
    assert.ok(emptyCategory.includes('No service projects'));
    assert.ok(emptyCategory.includes('&lt;script&gt;'));
    const emptyProject = await ejs.renderFile('src/views/project.ejs', {
        ...locals, projectDetails: { title: 'Example', description: '', organization_id: 1,
            organization_name: 'Partner', date: new Date(), location: 'Provo' }, categories: []
    });
    assert.ok(emptyProject.includes('No categories'));
    const emptyUpcoming = await ejs.renderFile('src/views/projects.ejs', { ...locals, projects: [] });
    assert.ok(emptyUpcoming.includes('No upcoming service projects'));
    console.log('PASS: empty states and escaped category names');
} finally {
    server.kill();
    if (db.close) await db.close();
    else await db.end();
}
