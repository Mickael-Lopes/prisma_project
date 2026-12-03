-- Outbox genérico: além de user.registered, passa a gravar course.created.
ALTER TABLE "OutboxEvent"
  ADD COLUMN "type" TEXT NOT NULL DEFAULT 'user.registered',
  ADD COLUMN "payload" JSONB,
  ALTER COLUMN "userId" DROP NOT NULL;
