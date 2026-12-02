CREATE TABLE IF NOT EXISTS "EditorialAccess" (
  "tenantId" TEXT PRIMARY KEY REFERENCES "Tenant"("id") ON DELETE CASCADE,
  "status" TEXT NOT NULL CHECK ("status" IN ('INCLUDED', 'PAID', 'REVOKED')),
  "paymentReference" TEXT,
  "updatedBy" TEXT NOT NULL,
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK ("status" <> 'PAID' OR ("paymentReference" IS NOT NULL AND length(trim("paymentReference")) >= 3))
);
