// Run from frontend: node src/services/api.test.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const Module = require('node:module');
// Load the actual TypeScript services and their imports without a browser.
Module._extensions['.ts'] = (module, filename) => {
  const source = fs.readFileSync(filename, 'utf8');
  module._compile(ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText, filename);
};
global.sessionStorage = { getItem: () => 'test-token', removeItem: () => {}, setItem: () => {} };
global.window = new EventTarget();
const { loadDatabase, request } = require('./api.ts');
const collections = ['users', 'categories', 'courses', 'modules', 'lessons', 'tracks', 'trackCourses', 'plans', 'enrollments', 'lessonProgress', 'reviews', 'certificates', 'subscriptions', 'payments'];
const calls = [];
let profile = 'USER';
global.fetch = async url => {
  calls.push(url);
  if (url === '/backend/auth/me') return Response.json({ userId: 7, name: 'Aluno', email: 'test@example.com', profile });
  if (url.startsWith('/backend/users') && profile === 'USER') throw new Error('USER must not request admin-only users');
  return Response.json([]);
};
(async () => {
  for (const role of ['USER', 'ADMIN']) {
    profile = role;
    calls.length = 0;
    const db = await loadDatabase();
    for (const key of collections) assert.ok(Array.isArray(db[key]), `${role}: missing ${key}`);
    assert.ok(calls.includes('/backend/enrollments?skip=0&take=100'));
    assert.ok(calls.includes('/backend/certificates?skip=0&take=100'));
    assert.ok(calls.includes('/backend/lesson-progress?skip=0&take=100'));
    assert.equal(calls.some(url => url.startsWith('/backend/users')), role === 'ADMIN');
    if (role === 'USER') assert.equal(db.users[0].id, 7);
  }
  await request('lessonProgress/7/9', 'PATCH', { status: 'COMPLETED' });
  assert.equal(calls.at(-1), '/backend/lesson-progress/7/9');
  global.fetch = async url => Response.json(url.endsWith('auth/me') ? { profile: 'ADMIN' } : {});
  await assert.rejects(loadDatabase(), /dados inválidos/);
  console.log('PASS: all platform collections load for USER and ADMIN, role restrictions, composite route and invalid response handling.');
})().catch(error => { console.error(error); process.exitCode = 1; });
