ALTER TABLE "Enrollment" ADD COLUMN "requiresSubscription" BOOLEAN NOT NULL DEFAULT false;
CREATE TABLE "StoreAccess" (
  "userId" INTEGER PRIMARY KEY REFERENCES "User"("id") ON DELETE CASCADE,
  "productId" TEXT, "expiresAt" TIMESTAMP(3), "verifiedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE "OutboxEvent" (
  "id" TEXT PRIMARY KEY, "userId" INTEGER NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "publishedAt" TIMESTAMP(3),
  "attempts" INTEGER NOT NULL DEFAULT 0, "nextAttemptAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "OutboxEvent_publishedAt_nextAttemptAt_idx" ON "OutboxEvent"("publishedAt", "nextAttemptAt");
CREATE TABLE "WelcomeNotification" (
  "userId" INTEGER PRIMARY KEY REFERENCES "User"("id") ON DELETE CASCADE,
  "eventId" TEXT NOT NULL UNIQUE, "sentAt" TIMESTAMP(3), "attempts" INTEGER NOT NULL DEFAULT 0,
  "nextAttemptAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "ticketId" TEXT, "receiptAt" TIMESTAMP(3)
);
CREATE TABLE "PushDevice" (
  "token" TEXT PRIMARY KEY, "userId" INTEGER NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE INDEX "PushDevice_userId_idx" ON "PushDevice"("userId");
