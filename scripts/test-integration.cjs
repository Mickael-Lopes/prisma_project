// Each run owns a fresh schema. No application data is used or removed.
require('dotenv/config');
const { Client } = require('pg');
const { randomUUID } = require('node:crypto');
const { spawnSync } = require('node:child_process');
const path = require('node:path');

async function main() {
  if (!process.env.DATABASE_URL)
    throw new Error('Defina DATABASE_URL para executar os testes.');
  const schema = `crud_test_${randomUUID().replaceAll('-', '')}`;
  const url = new URL(process.env.DATABASE_URL);
  url.searchParams.set('schema', schema);
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  const env = {
    ...process.env,
    KAFKA_BROKERS: '',
    DATABASE_URL: url.toString(),
    JWT_SECRET: randomUUID(),
    CRUD_TEST_SCHEMA: schema,
  };
  await client.connect();
  let created = false;
  try {
    await client.query(`CREATE SCHEMA "${schema}"`);
    created = true;
    for (const args of [
      [path.resolve('node_modules/prisma/build/index.js'), 'migrate', 'deploy'],
      ['--test', '--test-concurrency=1', 'test/platform.integration.cjs', 'test/mobile.integration.cjs', ...(process.env.KAFKA_TEST_BROKERS ? ['test/kafka.integration.cjs'] : [])],
    ]) {
      const result = spawnSync(process.execPath, args, {
        env,
        stdio: 'inherit',
        timeout: 120000,
      });
      if (result.error) throw result.error;
      if (result.status !== 0) {
        process.exitCode = result.status || 1;
        break;
      }
    }
  } finally {
    if (created && /^crud_test_[a-f0-9]{32}$/.test(schema)) {
      await client.query(`DROP SCHEMA "${schema}" CASCADE`);
    }
    await client.end();
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
