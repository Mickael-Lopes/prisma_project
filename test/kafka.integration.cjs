const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
process.env.KAFKA_WELCOME_TOPIC = 'lumina-test-' + randomUUID();
process.env.KAFKA_WELCOME_GROUP = process.env.KAFKA_WELCOME_TOPIC;
process.env.KAFKA_COURSE_TOPIC = process.env.KAFKA_WELCOME_TOPIC + '.course';
const { Kafka, logLevel } = require('kafkajs');
const { PrismaService } = require('../dist/src/prisma/prisma.service');
const { WelcomeWorker } = require('../dist/src/mobile/welcome.worker');
const { CourseService } = require('../dist/src/courses/courses.service');

describe('Kafka — outbox, consumidor e entrega de boas-vindas', () => {
  let db, worker, originalFetch;
  before(async () => {
    assert.match(process.env.CRUD_TEST_SCHEMA || '', /^crud_test_[a-f0-9]{32}$/);
    process.env.KAFKA_BROKERS = process.env.KAFKA_TEST_BROKERS || 'localhost:9092';
    db = new PrismaService(); worker = new WelcomeWorker(db);
    originalFetch = global.fetch;
  });
  after(async () => {
    global.fetch = originalFetch;
    await worker.onModuleDestroy(); await db.$disconnect();
    const admin = new Kafka({ brokers: process.env.KAFKA_BROKERS.split(','), logLevel: logLevel.ERROR }).admin();
    try { await admin.connect(); await admin.deleteTopics({ topics: [process.env.KAFKA_WELCOME_TOPIC, process.env.KAFKA_WELCOME_TOPIC + '.dlq', process.env.KAFKA_COURSE_TOPIC] }); }
    finally { await admin.disconnect(); }
  });
  it('publica cadastro, consome uma vez, espera token e repete entrega após falha', async () => {
    const user = await db.user.create({ data: { email: 'kafka-' + randomUUID() + '@example.com', password: 'hash', name: 'Kafka' } });
    const event = await db.outboxEvent.create({ data: { userId: user.id } });
    await worker.tick();
    for (let i = 0; i < 40 && !await db.welcomeNotification.findUnique({ where: { userId: user.id } }); i++) await new Promise(resolve => setTimeout(resolve, 250));
    assert.ok((await db.outboxEvent.findUnique({ where: { id: event.id } })).publishedAt);
    assert.ok(await db.welcomeNotification.findUnique({ where: { userId: user.id } }));
    const token = 'ExponentPushToken[kafka-test]';
    await db.pushDevice.create({ data: { userId: user.id, token } });
    let sends = 0;
    global.fetch = async (url, options) => {
      assert.ok(String(url).endsWith('/send'));
      assert.equal(JSON.parse(options.body).to, token);
      sends++;
      if (sends === 1) throw new Error('Falha transitória');
      return { ok: true, json: async () => ({ data: { status: 'ok', id: randomUUID() } }) };
    };
    await worker.tick();
    assert.equal((await db.welcomeNotification.findUnique({ where: { userId: user.id } })).attempts, 1);
    await db.welcomeNotification.update({ where: { userId: user.id }, data: { nextAttemptAt: new Date(0) } });
    await worker.tick();
    assert.ok((await db.welcomeNotification.findUnique({ where: { userId: user.id } })).sentAt);
    await worker.tick(); assert.equal(sends, 2);
    const producer = new Kafka({ brokers: process.env.KAFKA_BROKERS.split(','), logLevel: logLevel.ERROR }).producer();
    try { await producer.connect(); await producer.send({ topic: process.env.KAFKA_WELCOME_TOPIC, messages: [{ value: JSON.stringify({ id: event.id, userId: user.id }) }] }); }
    finally { await producer.disconnect(); }
    await new Promise(resolve => setTimeout(resolve, 1000));
    assert.equal(await db.welcomeNotification.count({ where: { userId: user.id } }), 1);
  });
  it('publica course.created no Kafka ao cadastrar um curso', async () => {
    const instructor = await db.user.create({ data: { email: 'kafka-course-' + randomUUID() + '@example.com', password: 'hash', name: 'Instrutor' } });
    const category = await db.category.create({ data: { name: 'Kafka ' + randomUUID(), description: 'Kafka' } });
    const course = await new CourseService(db).create({ title: 'Curso Kafka', description: 'Evento', instructorId: instructor.id, categoryId: category.id, level: 'BEGINNER' });
    const event = await db.outboxEvent.findFirstOrThrow({ where: { type: 'course.created', payload: { path: ['courseId'], equals: course.id } } });
    await worker.tick();
    assert.ok((await db.outboxEvent.findUnique({ where: { id: event.id } })).publishedAt);
    const consumer = new Kafka({ brokers: process.env.KAFKA_BROKERS.split(','), logLevel: logLevel.ERROR }).consumer({ groupId: 'lumina-test-' + randomUUID() });
    try {
      await consumer.connect();
      await consumer.subscribe({ topic: process.env.KAFKA_COURSE_TOPIC, fromBeginning: true });
      const received = await new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('course.created não recebido')), 15000);
        consumer.run({ eachMessage: async ({ message }) => { clearTimeout(timer); resolve(message); } });
      });
      assert.equal(received.key.toString(), String(course.id));
      const value = JSON.parse(received.value.toString());
      assert.equal(value.type, 'course.created');
      assert.equal(value.courseId, course.id);
      assert.equal(value.title, 'Curso Kafka');
      assert.equal(value.id, event.id);
    } finally { await consumer.disconnect(); }
  });
});
