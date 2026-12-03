const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { Test } = require('@nestjs/testing');
const { SwaggerModule, DocumentBuilder } = require('@nestjs/swagger');
const { AppModule } = require('../dist/src/app.module');
const { createValidationPipe } = require('../dist/src/common/validation');
const { PrismaService } = require('../dist/src/prisma/prisma.service');
const bcrypt = require('bcrypt');

describe(
  'Plataforma de cursos: HTTP + PostgreSQL',
  { concurrency: false },
  () => {
    let app, server, token, user, admin;
    const records = [];
    const ids = {};
    const auth = () => ({ Authorization: `Bearer ${token}` });
    const date = '2026-01-01T00:00:00.000Z';
    const end = '2027-01-01T00:00:00.000Z';

    before(async () => {
      assert.match(
        process.env.CRUD_TEST_SCHEMA || '',
        /^crud_test_[a-f0-9]{32}$/,
      );
      assert.equal(
        new URL(process.env.DATABASE_URL).searchParams.get('schema'),
        process.env.CRUD_TEST_SCHEMA,
      );
      const module = await Test.createTestingModule({
        imports: [AppModule],
      }).compile();
      app = module.createNestApplication();
      app.useGlobalPipes(createValidationPipe());
      await app.init();
      server = app.getHttpServer();
      admin = await app.get(PrismaService).user.create({ data: {
        email: 'admin@example.com', name: 'Administrador Teste',
        password: await bcrypt.hash('senha123', 10), profile: 'ADMIN',
      } });
      token = (await request(server).post('/auth/login').send({ email: admin.email, password: 'senha123' }).expect(200)).body.access_token;
    });
    after(async () => {
      if (app) await app.close();
    });

    it('cadastra usuário, autentica e não expõe hashes nas respostas', async () => {
      user = (
        await request(server)
          .post('/users')
          .set(auth())
          .send({
            name: 'Aluno Teste',
            email: 'aluno@example.com',
            password: 'senha123',
          })
          .expect(201)
      ).body;
      assert.equal(user.password, undefined);
      assert.equal(user.profile, 'USER');
      const extraAdmin = (await request(server).post('/users').set(auth()).send({ name: 'Segundo Admin', email: 'second-admin@example.com', password: 'senha123', profile: 'ADMIN' }).expect(201)).body;
      assert.equal((await app.get(PrismaService).user.findUnique({ where: { id: extraAdmin.id } })).profile, 'ADMIN');
      await request(server).delete('/users/' + extraAdmin.id).set(auth()).expect(200);
      await request(server)
        .post('/auth/login')
        .send({ email: user.email, password: 'errada' })
        .expect(401);
      const userToken = (
        await request(server)
          .post('/auth/login')
          .send({ email: user.email, password: 'senha123' })
          .expect(200)
      ).body.access_token;
      assert.ok(userToken);
      await request(server).post('/users').send({ name: 'Bloqueado', email: 'blocked@example.com', password: 'senha123' }).expect(401);
      await request(server).get('/auth/me').set({ Authorization: `Bearer ${userToken}` }).expect(200).expect(res => assert.equal(res.body.profile, 'USER'));
      await request(server).get('/users').set({ Authorization: `Bearer ${userToken}` }).expect(403);
      for (const route of ['users', 'category', 'courses', 'modules', 'lessons', 'enrollments', 'lesson-progress', 'reviews', 'tracks', 'track-courses', 'certificates', 'plans', 'subscriptions', 'payments']) {
        for (const method of ['post', 'patch', 'delete']) {
          const suffix = method === 'post' ? '' : ['lesson-progress', 'track-courses'].includes(route) ? '/1/1' : '/1';
          await request(server)[method](`/${route}${suffix}`).set({ Authorization: `Bearer ${userToken}` }).send({ profile: 'ADMIN' }).expect(403);
        }
      }
      // O perfil é consultado no banco, mesmo com um token já emitido.
      await app.get(PrismaService).user.update({ where: { id: admin.id }, data: { profile: 'USER' } });
      await request(server).post('/courses').set(auth()).send({}).expect(403);
      await app.get(PrismaService).user.update({ where: { id: admin.id }, data: { profile: 'ADMIN' } });
      await request(server).get('/courses').expect(401);
      const updated = (
        await request(server)
          .patch(`/users/${user.id}`)
          .set(auth())
          .send({ name: 'Aluno Atualizado', password: 'senha456' })
          .expect(200)
      ).body;
      assert.equal(updated.name, 'Aluno Atualizado');
      assert.equal(updated.password, undefined);
      await request(server)
        .post('/auth/login')
        .send({ email: user.email, password: 'senha456' })
        .expect(200);
      const list = (await request(server).get('/users').set(auth()).expect(200))
        .body;
      assert.ok(list.some((item) => item.id === user.id));
      assert.ok(list.every((item) => !('password' in item)));
      assert.equal(
        (await request(server).get(`/users/${user.id}`).set(auth()).expect(200))
          .body.password,
        undefined,
      );
    });

    it('cria, lista, consulta e atualiza os outros 13 recursos', async () => {
      const cases = [
        [
          'category',
          () => ({ name: 'Tecnologia', description: 'Cursos de tecnologia' }),
          { description: 'Descrição atualizada' },
        ],
        [
          'courses',
          () => ({
            title: 'NestJS',
            description: 'API REST',
            instructorId: user.id,
            categoryId: ids.category,
            level: 'BEGINNER',
            totalHours: 10.5,
          }),
          { title: 'NestJS atualizado' },
        ],
        [
          'modules',
          () => ({ courseId: ids.courses, title: 'Introdução', order: 1 }),
          { title: 'Introdução atualizada' },
        ],
        [
          'lessons',
          () => ({
            moduleId: ids.modules,
            title: 'Primeira aula',
            contentType: 'VIDEO',
            contentUrl: 'https://example.com/aula',
            durationMinutes: 10,
            order: 1,
          }),
          { durationMinutes: 15 },
        ],
        [
          'enrollments',
          () => ({ userId: user.id, courseId: ids.courses, enrolledAt: date }),
          { completedAt: end },
        ],
        [
          'lesson-progress',
          () => ({ userId: user.id, lessonId: ids.lessons }),
          { status: 'COMPLETED' },
        ],
        [
          'reviews',
          () => ({
            userId: user.id,
            courseId: ids.courses,
            rating: 5,
            comment: 'Bom curso',
          }),
          { comment: null, rating: 4 },
        ],
        [
          'tracks',
          () => ({
            categoryId: ids.category,
            title: 'Backend',
            description: 'Desenvolvimento de APIs',
          }),
          { title: 'Backend atualizado' },
        ],
        [
          'track-courses',
          () => ({ trackId: ids.tracks, courseId: ids.courses, order: 1 }),
          { order: 2 },
        ],
        [
          'certificates',
          () => ({
            userId: user.id,
            courseId: ids.courses,
            trackId: ids.tracks,
          }),
          { trackId: null },
        ],
        [
          'plans',
          () => ({
            name: 'Anual',
            description: 'Acesso completo',
            price: 99.9,
            durationMonths: 12,
          }),
          { price: 120.5 },
        ],
        [
          'subscriptions',
          () => ({
            userId: user.id,
            planId: ids.plans,
            startsAt: date,
            endsAt: end,
          }),
          { endsAt: '2028-01-01T00:00:00.000Z' },
        ],
        [
          'payments',
          () => ({
            subscriptionId: ids.subscriptions,
            amount: 120.5,
            paidAt: date,
            method: 'PIX',
            gatewayTransactionId: 'test-transaction',
            endsAt: end,
          }),
          { method: 'CARD' },
        ],
      ];
      for (const [route, data, patch] of cases) {
        const body = data();
        const created = (
          await request(server)
            .post(`/${route}`)
            .set(auth())
            .send(body)
            .expect(201)
        ).body;
        ids[route] = created.id;
        const key =
          route === 'lesson-progress'
            ? `${user.id}/${ids.lessons}`
            : route === 'track-courses'
              ? `${ids.tracks}/${ids.courses}`
              : `${created.id}`;
        const path = `/${route}/${key}`;
        records.push({ route, path, body, created });
        const found = (await request(server).get(path).set(auth()).expect(200))
          .body;
        assert.deepEqual(found, created);
        const listed = (
          await request(server)
            .get(`/${route}?take=1&skip=0`)
            .set(auth())
            .expect(200)
        ).body;
        assert.equal(listed.length, 1);
        const updated = (
          await request(server).patch(path).set(auth()).send(patch).expect(200)
        ).body;
        for (const [field, value] of Object.entries(patch)) {
          assert.equal(
            updated[field],
            field === 'price' ? String(value) : value,
            `${route}.${field}`,
          );
        }
        if (route === 'lesson-progress') assert.ok(updated.completedAt);
        if (route === 'certificates')
          assert.match(created.verificationCode, /^[0-9a-f-]{36}$/);
      }
    });

    it('valida campos, chaves, datas, enums, valores e paginação', async () => {
      const invalid = [
        ['category', { name: '', description: 'x' }],
        ['category', { name: 'x', descripion: 'campo incorreto' }],
        [
          'courses',
          {
            ...records.find((r) => r.route === 'courses').body,
            level: 'INVALID',
          },
        ],
        ['reviews', { userId: user.id, courseId: ids.courses, rating: 6 }],
        [
          'plans',
          { name: 'Inválido', description: 'x', price: -1, durationMonths: 1 },
        ],
        [
          'plans',
          {
            name: 'Inválido',
            description: 'x',
            price: 1.234,
            durationMonths: 1,
          },
        ],
        [
          'subscriptions',
          { userId: user.id, planId: ids.plans, startsAt: end, endsAt: date },
        ],
        [
          'subscriptions',
          {
            userId: user.id,
            planId: ids.plans,
            startsAt: 'invalid',
            endsAt: end,
          },
        ],
        [
          'enrollments',
          {
            userId: user.id,
            courseId: ids.courses,
            enrolledAt: end,
            completedAt: date,
          },
        ],
        [
          'payments',
          { ...records.find((r) => r.route === 'payments').body, amount: -5 },
        ],
      ];
      for (const [route, body] of invalid)
        await request(server)
          .post(`/${route}`)
          .set(auth())
          .send(body)
          .expect(400);
      for (const route of ['users', ...records.map((r) => r.route)]) {
        await request(server).get(`/${route}?take=101`).set(auth()).expect(400);
        await request(server).get(`/${route}?skip=-1`).set(auth()).expect(400);
      }
      for (const record of records) {
        await request(server)
          .patch(record.path)
          .set(auth())
          .send({ unknown: true })
          .expect(400);
      }
      for (const startsAt of [0, true, '2026-02-30T00:00:00Z']) {
        await request(server)
          .post('/subscriptions')
          .set(auth())
          .send({ userId: user.id, planId: ids.plans, startsAt, endsAt: end })
          .expect(400);
      }
      await request(server)
        .patch(`/plans/${ids.plans}`)
        .set(auth())
        .send({ name: null })
        .expect(400);
      await request(server)
        .patch(`/courses/${ids.courses}`)
        .set(auth())
        .send({ publishedAt: null })
        .expect(400);
      await request(server)
        .patch(`/subscriptions/${ids.subscriptions}`)
        .set(auth())
        .send({ endsAt: '2025-01-01T00:00:00Z' })
        .expect(400);
      await request(server)
        .patch(`/users/${user.id}`)
        .set(auth())
        .send({ profile: 'INVALID' })
        .expect(400);
      await request(server)
        .get('/courses/not-a-number')
        .set(auth())
        .expect(400);
      await request(server).get('/courses/0').set(auth()).expect(400);
      await request(server).get('/courses/2147483648').set(auth()).expect(400);
      await request(server)
        .get('/courses?categoryId=abc')
        .set(auth())
        .expect(400);
      await request(server)
        .patch(`/track-courses/${ids.tracks}/${ids.courses}`)
        .set(auth())
        .send({ courseId: 55 })
        .expect(400);
    });

    it('trata duplicidades, relacionamentos inválidos e registros ausentes', async () => {
      for (const route of [
        'category',
        'enrollments',
        'lesson-progress',
        'reviews',
        'payments',
        'modules',
        'lessons',
        'track-courses',
      ]) {
        await request(server)
          .post(`/${route}`)
          .set(auth())
          .send(records.find((r) => r.route === route).body)
          .expect(409);
      }
      await request(server)
        .post('/users')
        .set(auth())
        .send({ name: 'Duplicado', email: user.email, password: 'senha123' })
        .expect(409);
      await request(server)
        .post('/courses')
        .set(auth())
        .send({
          title: 'FK inválida',
          description: 'x',
          instructorId: user.id,
          categoryId: 2147483647,
          level: 'BEGINNER',
        })
        .expect(409);
      for (const route of [
        'users',
        'category',
        'courses',
        'modules',
        'lessons',
        'enrollments',
        'reviews',
        'tracks',
        'certificates',
        'plans',
        'subscriptions',
        'payments',
        'lesson-progress',
        'track-courses',
      ]) {
        const suffix = ['lesson-progress', 'track-courses'].includes(route)
          ? '2147483647/2147483647'
          : '2147483647';
        await request(server)
          .get(`/${route}/${suffix}`)
          .set(auth())
          .expect(404);
        await request(server)
          .patch(`/${route}/${suffix}`)
          .set(auth())
          .send({})
          .expect(404);
        await request(server)
          .delete(`/${route}/${suffix}`)
          .set(auth())
          .expect(404);
      }
      await request(server)
        .delete(`/category/${ids.category}`)
        .set(auth())
        .expect(409);
      await request(server)
        .delete(`/courses/${ids.courses}`)
        .set(auth())
        .expect(409);
      await request(server).delete(`/users/${user.id}`).set(auth()).expect(409);
    });

    it('filtra relações, ordena conteúdo e permite reabrir uma aula concluída', async () => {
      for (const [route, field, id] of [
        ['courses', 'categoryId', ids.category],
        ['modules', 'courseId', ids.courses],
        ['lessons', 'moduleId', ids.modules],
        ['tracks', 'categoryId', ids.category],
        ['enrollments', 'userId', user.id],
        ['subscriptions', 'planId', ids.plans],
        ['payments', 'subscriptionId', ids.subscriptions],
      ]) {
        const found = (
          await request(server)
            .get(`/${route}?${field}=${id}`)
            .set(auth())
            .expect(200)
        ).body;
        assert.equal(found.length, 1);
        assert.equal(found[0][field], id);
        assert.deepEqual(
          (
            await request(server)
              .get(`/${route}?${field}=2147483647`)
              .set(auth())
              .expect(200)
          ).body,
          [],
        );
      }
      const extra = (
        await request(server)
          .post('/modules')
          .set(auth())
          .send({ courseId: ids.courses, title: 'Segundo', order: 2 })
          .expect(201)
      ).body;
      const modules = (
        await request(server)
          .get(`/modules?courseId=${ids.courses}`)
          .set(auth())
          .expect(200)
      ).body;
      assert.deepEqual(
        modules.map((m) => m.order),
        [1, 2],
      );
      await request(server)
        .delete(`/modules/${extra.id}`)
        .set(auth())
        .expect(200);
      const path = `/lesson-progress/${user.id}/${ids.lessons}`;
      const reopened = (
        await request(server)
          .patch(path)
          .set(auth())
          .send({ status: 'IN_PROGRESS' })
          .expect(200)
      ).body;
      assert.equal(reopened.completedAt, null);
      await request(server)
        .patch(path)
        .set(auth())
        .send({ completedAt: end })
        .expect(400);
      assert.ok(
        (
          await request(server)
            .patch(path)
            .set(auth())
            .send({ status: 'COMPLETED' })
            .expect(200)
        ).body.completedAt,
      );
    });

    it('publica os cinco métodos de cada recurso no Swagger', () => {
      const document = SwaggerModule.createDocument(
        app,
        new DocumentBuilder().setTitle('Test').setVersion('1').build(),
      );
      assert.equal(
        document.components.schemas.CreateCertificateDto.properties.trackId
          .type,
        'number',
      );
      assert.equal(
        document.components.schemas.CreateReviewDto.properties.comment.type,
        'string',
      );
      assert.deepEqual(document.components.schemas.CreateUserDto.properties.profile.enum, ['ADMIN', 'USER']);
      for (const route of ['users', ...records.map((r) => r.route)]) {
        assert.ok(document.paths[`/${route}`].get);
        for (const name of ['skip', 'take']) {
          const parameter = document.paths[`/${route}`].get.parameters.find(p => p.name === name);
          assert.equal(parameter.schema.type, 'number');
          assert.equal(parameter.schema.allOf, undefined);
        }
        assert.ok(document.paths[`/${route}`].post);
        assert.ok(document.paths[`/${route}`].post.responses['403']);
        assert.ok(document.paths[`/${route}`].post.responses['401']);
        const suffix =
          route === 'lesson-progress'
            ? '{userId}/{lessonId}'
            : route === 'track-courses'
              ? '{trackId}/{courseId}'
              : '{id}';
        for (const method of ['get', 'patch', 'delete'])
          assert.ok(document.paths[`/${route}/${suffix}`][method]);
        for (const method of ['patch', 'delete'])
          assert.ok(document.paths[`/${route}/${suffix}`][method].responses['403']);
      }
    });

    it('permite aprendizado próprio para USER e mantém a gestão protegida', async () => {
      const learner = (await request(server).post('/users').set(auth()).send({ name: 'Aluno Independente', email: 'learning@example.com', password: 'senha123', profile: 'USER' }).expect(201)).body;
      const learnerToken = (await request(server).post('/auth/login').send({ email: learner.email, password: 'senha123' }).expect(200)).body.access_token;
      const learnerAuth = { Authorization: 'Bearer ' + learnerToken };
      await app.get(PrismaService).storeAccess.create({ data: { userId: learner.id, expiresAt: new Date(Date.now() + 3600000), productId: 'test' } });
      const courseId = ids.courses, lessonId = ids.lessons;
      await request(server).post('/learning/courses/' + courseId + '/enroll').expect(401);
      await request(server).post('/learning/lessons/' + lessonId + '/complete').set(learnerAuth).expect(403);
      const enrollment = (await request(server).post('/learning/courses/' + courseId + '/enroll').set(learnerAuth).send({ userId: admin.id }).expect(201)).body;
      assert.equal(enrollment.userId, learner.id);
      assert.equal((await request(server).post('/learning/courses/' + courseId + '/enroll').set(learnerAuth).expect(201)).body.id, enrollment.id);
      await request(server).post('/learning/courses/' + courseId + '/certificate').set(learnerAuth).expect(403);
      const progress = (await request(server).post('/learning/lessons/' + lessonId + '/complete').set(learnerAuth).send({ userId: admin.id }).expect(201)).body;
      assert.equal(progress.userId, learner.id);
      assert.equal(progress.status, 'COMPLETED');
      assert.ok((await app.get(PrismaService).enrollment.findUnique({ where: { id: enrollment.id } })).completedAt);
      const certificate = (await request(server).post('/learning/courses/' + courseId + '/certificate').set(learnerAuth).expect(201)).body;
      assert.equal(certificate.userId, learner.id);
      assert.equal((await request(server).post('/learning/courses/' + courseId + '/certificate').set(learnerAuth).expect(201)).body.id, certificate.id);
      await request(server).get('/users').set(learnerAuth).expect(403);
      await request(server).post('/courses').set(learnerAuth).send({}).expect(403);
      await request(server).delete('/certificates/' + certificate.id).set(auth()).expect(200);
      await request(server).delete('/lesson-progress/' + learner.id + '/' + lessonId).set(auth()).expect(200);
      await request(server).delete('/enrollments/' + enrollment.id).set(auth()).expect(200);
      await request(server).delete('/users/' + learner.id).set(auth()).expect(200);
    });

    it('exclui todos os recursos na ordem das dependências', async () => {
      for (const record of [...records].reverse()) {
        await request(server).delete(record.path).set(auth()).expect(200);
        await request(server).get(record.path).set(auth()).expect(404);
      }
      const deleted = (
        await request(server)
          .delete(`/users/${user.id}`)
          .set(auth())
          .expect(200)
      ).body;
      assert.equal(deleted.password, undefined);
      await request(server).get(`/users/${user.id}`).set(auth()).expect(404);
    });
  },
);
