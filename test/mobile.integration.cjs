const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { Test } = require('@nestjs/testing');
const { AppModule } = require('../dist/src/app.module');
const { PrismaService } = require('../dist/src/prisma/prisma.service');
const { AccessService } = require('../dist/src/mobile/access.service');
const { createValidationPipe } = require('../dist/src/common/validation');

describe('Mobile — cadastro, conteúdo e assinatura', { concurrency: false }, () => {
  let app, server, db, userId, auth, course, lesson;
  before(async () => {
    assert.match(process.env.CRUD_TEST_SCHEMA || '', /^crud_test_[a-f0-9]{32}$/);
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication(); app.useGlobalPipes(createValidationPipe());
    await app.init(); server = app.getHttpServer(); db = app.get(PrismaService);
  });
  after(async () => { if (app) await app.close(); });
  it('cadastra USER, grava evento atomicamente e recusa perfil e duplicidade', async () => {
    const data = { name: 'Aluno Mobile', email: 'mobile@example.com', password: 'mobile123' };
    await request(server).post('/auth/register').send({ ...data, profile: 'ADMIN' }).expect(400);
    const response = await request(server).post('/auth/register').send(data).expect(201);
    auth = { Authorization: `Bearer ${response.body.access_token}` };
    const me = await request(server).get('/auth/me').set(auth).expect(200);
    userId = me.body.userId;
    assert.equal(me.body.profile, 'USER'); assert.equal(me.body.password, undefined);
    assert.equal(await db.outboxEvent.count({ where: { userId } }), 1);
    await request(server).post('/auth/register').send(data).expect(409);
    assert.equal(await db.outboxEvent.count({ where: { userId } }), 1);
    const category = await db.category.create({ data: { name: 'Mobile', description: 'Testes' } });
    course = await db.course.create({ data: { title: 'Curso Mobile', description: 'Integração', instructorId: userId, categoryId: category.id, level: 'BEGINNER' } });
    const module = await db.courseModule.create({ data: { courseId: course.id, title: 'Módulo', order: 1 } });
    lesson = await db.lesson.create({ data: { moduleId: module.id, title: 'Aula', contentType: 'TEXT', contentUrl: 'Conteúdo protegido', durationMinutes: 10, order: 1 } });
  });
  it('protege conteúdo e exige assinatura para novas matrículas', async () => {
    await request(server).get('/mobile/courses').expect(401);
    const detail = await request(server).get('/mobile/courses/' + course.id).set(auth).expect(200);
    assert.equal(detail.body.modules[0].lessons[0].contentUrl, undefined);
    await request(server).get('/mobile/lessons/' + lesson.id).set(auth).expect(403);
    const list = await request(server).get('/lessons?moduleId=' + lesson.moduleId).set(auth).expect(200);
    assert.equal(list.body[0].contentUrl, '');
    await request(server).post('/learning/courses/' + course.id + '/enroll').set(auth).expect(402);
    await db.storeAccess.create({ data: { userId, expiresAt: new Date(Date.now() + 3600000), productId: 'test' } });
    const [first, second] = await Promise.all([1, 2].map(() => request(server).post('/learning/courses/' + course.id + '/enroll').set(auth).expect(201)));
    assert.equal(first.body.id, second.body.id); assert.equal(first.body.requiresSubscription, true);
    await request(server).get('/mobile/lessons/' + lesson.id).set(auth).expect(200);
    await request(server).post('/learning/lessons/' + lesson.id + '/complete').set(auth).expect(201);
    const mine = await request(server).get('/mobile/my-courses').set(auth).expect(200);
    assert.equal(mine.body[0].completedLessons, 1);
    await db.storeAccess.update({ where: { userId }, data: { expiresAt: new Date(0) } });
    await request(server).get('/mobile/lessons/' + lesson.id).set(auth).expect(403);
    await request(server).post('/learning/lessons/' + lesson.id + '/complete').set(auth).expect(403);
    await db.enrollment.update({ where: { id: first.body.id }, data: { requiresSubscription: false } });
    await request(server).get('/mobile/lessons/' + lesson.id).set(auth).expect(200);
  });
  it('restringe matrículas e dispositivos à própria conta', async () => {
    const other = await db.user.create({ data: { name: 'Outro Mobile', email: 'other-mobile@example.com', password: 'hash' } });
    const otherEnrollment = await db.enrollment.create({ data: { userId: other.id, courseId: course.id } });
    const list = await request(server).get('/enrollments?userId=' + other.id).set(auth).expect(200);
    assert.ok(list.body.every(item => item.userId === userId));
    await request(server).get('/enrollments/' + otherEnrollment.id).set(auth).expect(403);
    await request(server).post('/mobile/devices').set(auth).send({ token: 'https://invalid' }).expect(400);
    await request(server).post('/mobile/devices').set(auth).send({ token: 'ExponentPushToken[mobile-test]' }).expect(201);
    assert.equal((await db.pushDevice.findUnique({ where: { token: 'ExponentPushToken[mobile-test]' } })).userId, userId);
    await request(server).delete('/mobile/devices').set(auth).send({ token: 'ExponentPushToken[mobile-test]' }).expect(200);
  });
  it('verifica assinaturas no servidor e recusa webhook sem autenticação', async () => {
    await request(server).post('/webhooks/revenuecat').send({ event: { app_user_id: 'lumina-' + userId } }).expect(401);
    const originalFetch = global.fetch;
    const originalKey = process.env.REVENUECAT_SECRET_KEY;
    const originalSandbox = process.env.REVENUECAT_ALLOW_SANDBOX;
    process.env.REVENUECAT_SECRET_KEY = 'test-key';
    process.env.REVENUECAT_ALLOW_SANDBOX = 'false';
    try {
      const expires_date = new Date(Date.now() + 3600000).toISOString();
      global.fetch = async url => {
        assert.ok(String(url).endsWith('/lumina-' + userId));
        return { ok: true, json: async () => ({ subscriber: { entitlements: { lumina: { expires_date, product_identifier: 'monthly' } }, subscriptions: { monthly: { is_sandbox: false } } } }) };
      };
      const access = app.get(AccessService);
      assert.equal((await access.sync(userId)).active, true);
      assert.equal((await access.sync(userId)).active, true);
      assert.equal(await db.storeAccess.count({ where: { userId } }), 1);
      global.fetch = async () => ({ ok: true, json: async () => ({ subscriber: { entitlements: {}, subscriptions: {} } }) });
      assert.equal((await access.sync(userId)).active, false);
    } finally {
      global.fetch = originalFetch;
      if (originalKey === undefined) delete process.env.REVENUECAT_SECRET_KEY; else process.env.REVENUECAT_SECRET_KEY = originalKey;
      if (originalSandbox === undefined) delete process.env.REVENUECAT_ALLOW_SANDBOX; else process.env.REVENUECAT_ALLOW_SANDBOX = originalSandbox;
    }
  });
});
