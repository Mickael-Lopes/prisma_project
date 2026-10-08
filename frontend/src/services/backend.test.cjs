// Run from frontend: node src/services/backend.test.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');

(async () => {
  global.window = new EventTarget();
  const storage = new Map();
  global.sessionStorage = {
    getItem: key => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
    removeItem: key => storage.delete(key),
  };
  const source = fs.readFileSync(__dirname + '/backend.ts', 'utf8');
  const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const api = await import('data:text/javascript;base64,' + Buffer.from(compiled).toString('base64'));
  const calls = [];
  global.fetch = async (url, options) => {
    calls.push({ url, options });
    if (url.endsWith('auth/login')) return Response.json({ access_token: 'test-token' });
    if (url.includes('skip=0')) return Response.json(Array.from({ length: 100 }, (_, id) => ({ id })));
    if (url.includes('skip=100')) return Response.json([{ id: 100 }]);
    return Response.json({ id: 101 });
  };
  await api.login('test@example.com', 'test-password');
  assert.equal(api.hasSession(), true);
  assert.equal((await api.listUsers()).length, 101);
  assert.equal(calls[1].options.headers.Authorization, 'Bearer test-token');
  await api.backendRequest('users', 'POST', { name: 'Test', email: 'test@example.com', password: 'test-password' });
  const create = calls.at(-1);
  assert.equal(create.url, '/backend/users');
  assert.deepEqual(JSON.parse(create.options.body), { name: 'Test', email: 'test@example.com', password: 'test-password' });
  global.fetch = async () => Response.json({ message: ['email inválido'] }, { status: 400 });
  await assert.rejects(api.backendRequest('users', 'POST', {}), /email inválido/);
  global.fetch = async () => Response.json({}, { status: 401 });
  await assert.rejects(api.listUsers(), /sessão expirou/);
  assert.equal(api.hasSession(), false);
  assert.equal(storage.size, 0);
  global.fetch = async () => { throw new Error('network'); };
  await assert.rejects(api.listUsers(), /conectar à API/);
  console.log('PASS: API routing, JWT, pagination, create payload, validation, expired session and network error.');
})().catch(error => { console.error(error); process.exitCode = 1; });
