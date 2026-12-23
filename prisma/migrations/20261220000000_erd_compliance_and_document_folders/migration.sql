-- Add contractor & audit tracking fields to compliance_records
ALTER TABLE "compliance_records"
  ADD COLUMN IF NOT EXISTS "contractor_id" UUID,
  ADD COLUMN IF NOT EXISTS "contractor_name" TEXT,
  ADD COLUMN IF NOT EXISTS "created_by_user_id" UUID,
  ADD COLUMN IF NOT EXISTS "updated_by_user_id" UUID;

CREATE INDEX IF NOT EXISTS "compliance_records_contractor_id_idx"
  ON "compliance_records"("contractor_id");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'compliance_records_contractor_id_fkey'
  ) THEN
    ALTER TABLE "compliance_records"
      ADD CONSTRAINT "compliance_records_contractor_id_fkey"
      FOREIGN KEY ("contractor_id") REFERENCES "contractors"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

-- Update maintenance_jobs: composite unique (external_source, external_item_id) + audit user columns
DROP INDEX IF EXISTS "maintenance_jobs_external_item_id_key";

ALTER TABLE "maintenance_jobs"
  ADD COLUMN IF NOT EXISTS "created_by_user_id" UUID,
  ADD COLUMN IF NOT EXISTS "updated_by_user_id" UUID;

CREATE UNIQUE INDEX IF NOT EXISTS "maintenance_jobs_external_source_external_item_id_key"
  ON "maintenance_jobs"("external_source", "external_item_id");

-- Create document_folders table for per-record Drive/Storage folder mapping
CREATE TABLE IF NOT EXISTS "document_folders" (
  "id" UUID NOT NULL,
  "company_id" UUID NOT NULL,
  "owner_type" "DocumentOwnerType" NOT NULL,
  "owner_id" UUID NOT NULL,
  "provider" "StorageProvider" NOT NULL DEFAULT 'GOOGLE_DRIVE',
  "provider_folder_id" TEXT NOT NULL,
  "folder_name" TEXT NOT NULL DEFAULT '',
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL,
  CONSTRAINT "document_folders_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "document_folders_provider_owner_type_owner_id_key"
  ON "document_folders"("provider", "owner_type", "owner_id");

CREATE INDEX IF NOT EXISTS "document_folders_company_id_owner_type_owner_id_idx"
  ON "document_folders"("company_id", "owner_type", "owner_id");
