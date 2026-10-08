const assert = require('node:assert/strict');
const request = require('supertest');
const server = require('./server.cjs');
(async () => {
  await request(server).get('/db').expect(200);
  for (const method of ['post', 'patch', 'put', 'delete']) {
    const response = await request(server)[method]('/courses/1').send({ title: 'Bloqueado' }).expect(403);
    assert.match(response.body.message, /somente leitura/);
  }
  console.log('PASS: dados demonstrativos permitem leitura e bloqueiam todas as escritas.');
})().catch(error => { console.error(error); process.exitCode = 1; });
