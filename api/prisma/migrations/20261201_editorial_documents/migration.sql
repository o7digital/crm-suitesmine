CREATE TABLE IF NOT EXISTS "EditorialDocument" (
 "tenantId" TEXT NOT NULL REFERENCES "Tenant"("id") ON DELETE CASCADE,
 "id" TEXT NOT NULL,
 "kind" TEXT NOT NULL CHECK ("kind" IN ('map','draft')),
 "revision" INTEGER NOT NULL DEFAULT 1,
 "data" JSONB NOT NULL,
 "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY ("tenantId","id")
);
CREATE INDEX IF NOT EXISTS "EditorialDocument_tenant_kind" ON "EditorialDocument"("tenantId","kind");
