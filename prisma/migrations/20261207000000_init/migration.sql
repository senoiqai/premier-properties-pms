-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "public"."RecordStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "public"."UserStatus" AS ENUM ('INVITED', 'ACTIVE', 'ON_LEAVE', 'SUSPENDED', 'INACTIVE');

-- CreateEnum
CREATE TYPE "public"."PropertyType" AS ENUM ('FLAT', 'HOUSE', 'HMO', 'STUDIO', 'COMMERCIAL', 'BUNGALOW', 'MAISONETTE');

-- CreateEnum
CREATE TYPE "public"."PropertyClassification" AS ENUM ('PRIVATE', 'COUNCIL');

-- CreateEnum
CREATE TYPE "public"."PropertyPortfolioStatus" AS ENUM ('ACTIVE', 'INCOMPLETE', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "public"."PropertyOccupancyStatus" AS ENUM ('BOOKED', 'AVAILABLE', 'UNAVAILABLE', 'INCOMPLETE');

-- CreateEnum
CREATE TYPE "public"."UnitRoomType" AS ENUM ('STUDIO', 'ONE_BEDROOM', 'TWO_BEDROOM', 'THREE_BEDROOM', 'ONE_BED_FLAT', 'TWO_BED_FLAT', 'THREE_BED_FLAT', 'EN_SUITE_ROOM', 'WHOLE_HOUSE');

-- CreateEnum
CREATE TYPE "public"."UnitStatus" AS ENUM ('OCCUPIED', 'AVAILABLE', 'VACANT', 'UNDER_MAINTENANCE', 'ON_HOLD', 'RESERVED');

-- CreateEnum
CREATE TYPE "public"."TenantType" AS ENUM ('PRIVATE', 'COUNCIL_HOUSING', 'CORPORATE');

-- CreateEnum
CREATE TYPE "public"."TenantStatus" AS ENUM ('ACTIVE', 'NOTICE_GIVEN', 'ARREARS', 'FORMER');

-- CreateEnum
CREATE TYPE "public"."TenancyType" AS ENUM ('PRIVATE_AST', 'COUNCIL_TA', 'CORPORATE');

-- CreateEnum
CREATE TYPE "public"."RentFrequency" AS ENUM ('MONTHLY', 'WEEKLY', 'NIGHTLY');

-- CreateEnum
CREATE TYPE "public"."DepositScheme" AS ENUM ('DPS', 'TDS', 'MYDEPOSITS');

-- CreateEnum
CREATE TYPE "public"."LeaseStatus" AS ENUM ('ACTIVE', 'EXPIRING_SOON', 'PENDING_RENEWAL', 'EXPIRED', 'TERMINATED');

-- CreateEnum
CREATE TYPE "public"."ESignStatus" AS ENUM ('NONE', 'DRAFT', 'OUT_FOR_SIGNATURE', 'SIGNED', 'DECLINED', 'CANCELLED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "public"."LandlordContractType" AS ENUM ('FULL_MANAGEMENT', 'GUARANTEED_RENT', 'LET_ONLY');

-- CreateEnum
CREATE TYPE "public"."LandlordStatus" AS ENUM ('ACTIVE', 'ONBOARDING', 'INACTIVE');

-- CreateEnum
CREATE TYPE "public"."PayoutFrequency" AS ENUM ('MONTHLY', 'WEEKLY', 'FORTNIGHTLY');

-- CreateEnum
CREATE TYPE "public"."KeyType" AS ENUM ('MASTER_SET', 'FRONT_DOOR', 'COMMUNAL_FOB', 'METER_CUPBOARD', 'SPARE_SET');

-- CreateEnum
CREATE TYPE "public"."KeyStatus" AS ENUM ('IN_OFFICE', 'SIGNED_OUT', 'OVERDUE', 'LOST');

-- CreateEnum
CREATE TYPE "public"."KeyAction" AS ENUM ('SIGN_OUT', 'SIGN_IN', 'MARK_LOST');

-- CreateEnum
CREATE TYPE "public"."InvoiceType" AS ENUM ('RENT', 'COUNCIL_CHARGE', 'DEPOSIT', 'FEE', 'MAINTENANCE_RECHARGE');

-- CreateEnum
CREATE TYPE "public"."PayerType" AS ENUM ('TENANT', 'COUNCIL', 'LANDLORD');

-- CreateEnum
CREATE TYPE "public"."PaymentMethod" AS ENUM ('BANK_TRANSFER', 'DIRECT_DEBIT', 'COUNCIL_BACS', 'STANDING_ORDER', 'CARD', 'CASH');

-- CreateEnum
CREATE TYPE "public"."InvoiceStatus" AS ENUM ('PENDING', 'PARTIAL', 'PAID', 'OVERDUE', 'AWAITING_COUNCIL', 'VOID');

-- CreateEnum
CREATE TYPE "public"."PaymentRecordStatus" AS ENUM ('RECORDED', 'REVERSED');

-- CreateEnum
CREATE TYPE "public"."PayoutStatus" AS ENUM ('SCHEDULED', 'PROCESSING', 'PAID', 'ON_HOLD');

-- CreateEnum
CREATE TYPE "public"."ExpenseCategory" AS ENUM ('MAINTENANCE', 'COMPLIANCE', 'UTILITIES', 'INSURANCE', 'COUNCIL_TAX', 'LEGAL');

-- CreateEnum
CREATE TYPE "public"."ExpenseStatus" AS ENUM ('PENDING_APPROVAL', 'APPROVED', 'PAID', 'REJECTED');

-- CreateEnum
CREATE TYPE "public"."LedgerTransactionType" AS ENUM ('INVOICE_ISSUED', 'PAYMENT_RECEIVED', 'PAYMENT_REVERSAL', 'LANDLORD_PAYOUT', 'EXPENSE_RECORDED');

-- CreateEnum
CREATE TYPE "public"."ContractorTrade" AS ENUM ('PLUMBING_GAS', 'ELECTRICAL', 'GENERAL_MAINTENANCE', 'ROOFING_STRUCTURAL', 'COMPLIANCE_FIRE', 'CLEANING_INVENTORY');

-- CreateEnum
CREATE TYPE "public"."ContractorStatus" AS ENUM ('APPROVED', 'EXPIRING_INSURANCE', 'SUSPENDED');

-- CreateEnum
CREATE TYPE "public"."MaintenanceCategory" AS ENUM ('PLUMBING', 'ELECTRICAL', 'HEATING_GAS', 'BOILER_REPAIRS', 'PEST_CONTROL', 'ROOFING', 'WINDOW_REPAIRS', 'BLOCKAGE', 'GENERAL_REPAIRS', 'STRUCTURAL', 'APPLIANCES');

-- CreateEnum
CREATE TYPE "public"."MaintenancePriority" AS ENUM ('CRITICAL', 'EMERGENCY', 'URGENT', 'HIGH', 'MEDIUM', 'ROUTINE', 'LOW');

-- CreateEnum
CREATE TYPE "public"."MaintenanceStatus" AS ENUM ('OPEN', 'ASSIGNED', 'IN_PROGRESS', 'AWAITING_PARTS', 'AWAITING_INVOICE', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "public"."LandlordSignoffStatus" AS ENUM ('NOT_REQUIRED', 'AWAITING_LL', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "public"."OrganisedBy" AS ENUM ('PP', 'LL', 'UNASSIGNED');

-- CreateEnum
CREATE TYPE "public"."PaymentResponsibility" AS ENUM ('TBC', 'PP_PAYS', 'LL_PAYS', 'DEDUCT_FROM_LL', 'TEAM_SORTED');

-- CreateEnum
CREATE TYPE "public"."MaintenanceApprovalType" AS ENUM ('LANDLORD_SIGNOFF', 'QUOTE_APPROVAL', 'INTERNAL_APPROVAL');

-- CreateEnum
CREATE TYPE "public"."ApprovalDecision" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'NOT_REQUIRED');

-- CreateEnum
CREATE TYPE "public"."QuoteStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "public"."InspectionType" AS ENUM ('CHECK_IN', 'PERIODIC', 'CHECK_OUT', 'ROUTINE_QUARTERLY', 'MOVE_IN_INVENTORY', 'MOVE_OUT_CHECK', 'HMO_SAFETY', 'MID_TERM');

-- CreateEnum
CREATE TYPE "public"."InspectionStatus" AS ENUM ('SCHEDULED', 'COMPLETED', 'ACTION_REQUIRED', 'OVERDUE');

-- CreateEnum
CREATE TYPE "public"."ComplianceStatus" AS ENUM ('VALID', 'EXPIRING_SOON', 'EXPIRED', 'MISSING');

-- CreateEnum
CREATE TYPE "public"."StorageProvider" AS ENUM ('GOOGLE_DRIVE', 'GCS', 'DO_SPACES', 'LOCAL_DEV');

-- CreateEnum
CREATE TYPE "public"."DocumentOwnerType" AS ENUM ('PROPERTY', 'TENANT', 'LANDLORD', 'MAINTENANCE_JOB', 'COMPLIANCE', 'INVOICE', 'SYSTEM_TEMPLATE');

-- CreateEnum
CREATE TYPE "public"."DocumentCategory" AS ENUM ('LEASE_AGREEMENT', 'COMPLIANCE_CERTIFICATE', 'INSPECTION_REPORT', 'LANDLORD_CONTRACT', 'INVOICE', 'TEMPLATE', 'TENANT_ID', 'PASSPORT', 'RIGHT_TO_RENT', 'BANK_DETAILS', 'SIGNED_AGREEMENT', 'REPAIR_PHOTO');

-- CreateEnum
CREATE TYPE "public"."DocumentVisibility" AS ENUM ('STANDARD', 'CONFIDENTIAL', 'MAINTENANCE_JOB_ONLY');

-- CreateEnum
CREATE TYPE "public"."DocumentAccessAction" AS ENUM ('VIEW', 'DOWNLOAD', 'UPLOAD', 'CONFIDENTIALITY_CHANGED', 'DELETE');

-- CreateEnum
CREATE TYPE "public"."IntegrationProvider" AS ENUM ('GOOGLE_DRIVE', 'ADOBE_SIGN', 'GCS', 'DO_SPACES');

-- CreateEnum
CREATE TYPE "public"."IntegrationStatus" AS ENUM ('CONNECTED', 'DISCONNECTED', 'ERROR');

-- CreateEnum
CREATE TYPE "public"."WebhookStatus" AS ENUM ('RECEIVED', 'PROCESSED', 'FAILED', 'IGNORED_DUPLICATE');

-- CreateEnum
CREATE TYPE "public"."JobType" AS ENUM ('COMPLIANCE_REMINDER', 'EXPORT_CSV', 'EXPORT_XLSX', 'EXPORT_PDF', 'RECEIPT_PDF', 'DRIVE_FOLDER_SYNC', 'ADOBE_RECONCILE', 'EMAIL_DIGEST');

-- CreateEnum
CREATE TYPE "public"."JobStatus" AS ENUM ('QUEUED', 'RUNNING', 'COMPLETED', 'FAILED');

-- CreateEnum
CREATE TYPE "public"."NotificationChannel" AS ENUM ('IN_APP', 'EMAIL');

-- CreateEnum
CREATE TYPE "public"."NotificationCategory" AS ENUM ('COMPLIANCE', 'MAINTENANCE', 'FINANCE', 'TENANCY', 'SYSTEM');

-- CreateEnum
CREATE TYPE "public"."NotificationSeverity" AS ENUM ('INFO', 'WARNING', 'CRITICAL', 'SUCCESS');

-- CreateEnum
CREATE TYPE "public"."NotificationStatus" AS ENUM ('PENDING', 'SENT', 'FAILED', 'READ');

-- CreateTable
CREATE TABLE "public"."companies" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "legal_name" TEXT NOT NULL,
    "trading_name" TEXT NOT NULL,
    "company_registration_no" TEXT NOT NULL,
    "timezone" TEXT NOT NULL DEFAULT 'Europe/London',
    "default_currency" TEXT NOT NULL DEFAULT 'GBP',
    "date_format" TEXT NOT NULL DEFAULT 'DD/MM/YYYY',
    "compliance_alert_days" INTEGER NOT NULL DEFAULT 30,
    "lease_renewal_notice_days" INTEGER NOT NULL DEFAULT 60,
    "default_management_fee_percent" DECIMAL(5,2) NOT NULL DEFAULT 12.00,
    "email_digest_enabled" BOOLEAN NOT NULL DEFAULT true,
    "sms_urgent_alerts_enabled" BOOLEAN NOT NULL DEFAULT false,
    "auto_assign_maintenance" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "companies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."branches" (
    "id" UUID NOT NULL,
    "company_id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "area" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "postcode" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "manager_user_id" UUID,
    "manager_name" TEXT NOT NULL,
    "status" "public"."RecordStatus" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "branches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."users" (
    "id" UUID NOT NULL,
    "company_id" UUID NOT NULL,
    "employee_code" TEXT NOT NULL,
    "identity_provider" TEXT NOT NULL DEFAULT 'internal',
    "external_user_id" TEXT,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "first_name" TEXT NOT NULL,
    "last_name" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "phone" TEXT NOT NULL DEFAULT '',
    "department" TEXT NOT NULL DEFAULT 'Operations',
    "job_title" TEXT NOT NULL DEFAULT 'Staff',
    "avatar_initials" TEXT NOT NULL,
    "start_date" DATE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" "public"."UserStatus" NOT NULL DEFAULT 'ACTIVE',
    "two_factor_enabled" BOOLEAN NOT NULL DEFAULT false,
    "two_factor_secret_enc" TEXT,
    "two_factor_backup_codes_hash" JSONB,
    "last_login_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."sessions" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "token_hash" TEXT NOT NULL,
    "mfa_verified" BOOLEAN NOT NULL DEFAULT false,
    "ip_address" TEXT,
    "user_agent" TEXT,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "revoked_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."password_reset_tokens" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "token_hash" TEXT NOT NULL,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "used_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "password_reset_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."roles" (
    "id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "is_system" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."permissions" (
    "id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "module" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "permissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."role_permissions" (
    "role_id" UUID NOT NULL,
    "permission_id" UUID NOT NULL,

    CONSTRAINT "role_permissions_pkey" PRIMARY KEY ("role_id","permission_id")
);

-- CreateTable
CREATE TABLE "public"."user_roles" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "role_id" UUID NOT NULL,
    "company_id" UUID NOT NULL,
    "branch_id" UUID,

    CONSTRAINT "user_roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."user_branches" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "is_primary" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "user_branches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."audit_logs" (
    "id" UUID NOT NULL,
    "company_id" UUID NOT NULL,
    "branch_id" UUID,
    "actor_user_id" UUID,
    "action" TEXT NOT NULL,
    "entity_type" TEXT NOT NULL,
    "entity_id" TEXT NOT NULL,
    "before_json" JSONB,
    "after_json" JSONB,
    "metadata_json" JSONB,
    "ip" TEXT,
    "user_agent" TEXT,
    "request_id" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."landlords" (
    "id" UUID NOT NULL,
    "company_id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "company_name" TEXT,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "postal_address" TEXT NOT NULL DEFAULT '',
    "management_fee_percent" DECIMAL(5,2) NOT NULL DEFAULT 12.00,
    "contract_type" "public"."LandlordContractType" NOT NULL DEFAULT 'FULL_MANAGEMENT',
    "contract_start_date" DATE,
    "contract_end_date" DATE NOT NULL,
    "monthly_payout_estimate" DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    "payout_frequency" "public"."PayoutFrequency" NOT NULL DEFAULT 'MONTHLY',
    "paid_during_voids" BOOLEAN NOT NULL DEFAULT false,
    "bank_details_enc" TEXT,
    "status" "public"."LandlordStatus" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "landlords_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."properties" (
    "id" UUID NOT NULL,
    "company_id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "landlord_id" UUID,
    "code" TEXT NOT NULL,
    "property_id_number" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "address_line_1" TEXT NOT NULL,
    "address_line_2" TEXT,
    "city" TEXT NOT NULL DEFAULT 'London',
    "postcode" TEXT NOT NULL,
    "country" TEXT NOT NULL DEFAULT 'United Kingdom',
    "uprn" TEXT,
    "udprn" TEXT,
    "local_authority_borough" TEXT,
    "brma_area" TEXT,
    "type" "public"."PropertyType" NOT NULL DEFAULT 'FLAT',
    "classification" "public"."PropertyClassification" NOT NULL DEFAULT 'PRIVATE',
    "bedrooms" INTEGER NOT NULL DEFAULT 1,
    "bathrooms" INTEGER NOT NULL DEFAULT 1,
    "max_occupancy" INTEGER NOT NULL DEFAULT 2,
    "reception_rooms" INTEGER NOT NULL DEFAULT 1,
    "floor_level" TEXT,
    "furnished" BOOLEAN NOT NULL DEFAULT false,
    "has_gas" BOOLEAN NOT NULL DEFAULT true,
    "has_wheelchair_access" BOOLEAN NOT NULL DEFAULT false,
    "has_staired_access" BOOLEAN NOT NULL DEFAULT false,
    "requires_fra" BOOLEAN NOT NULL DEFAULT false,
    "requires_hmo_licence" BOOLEAN NOT NULL DEFAULT false,
    "requires_selective_licence" BOOLEAN NOT NULL DEFAULT false,
    "area" TEXT NOT NULL DEFAULT '',
    "note" TEXT NOT NULL DEFAULT '',
    "portfolio_status" "public"."PropertyPortfolioStatus" NOT NULL DEFAULT 'ACTIVE',
    "occupancy_status" "public"."PropertyOccupancyStatus" NOT NULL DEFAULT 'AVAILABLE',
    "monthly_rent_target" DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    "guaranteed_rent_start_date" DATE,
    "guaranteed_rent_end_date" DATE,
    "guaranteed_rent_amount" DECIMAL(12,2),
    "guaranteed_rent_frequency" "public"."PayoutFrequency",
    "paid_during_voids" BOOLEAN NOT NULL DEFAULT false,
    "council_borough" TEXT,
    "council_placement_ref" TEXT,
    "council_nightly_rate" DECIMAL(12,2),
    "has_repair" BOOLEAN NOT NULL DEFAULT false,
    "has_complaint" BOOLEAN NOT NULL DEFAULT false,
    "hero_image" TEXT NOT NULL DEFAULT '',
    "created_by_user_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "properties_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."property_images" (
    "id" UUID NOT NULL,
    "property_id" UUID NOT NULL,
    "document_id" UUID,
    "url" TEXT NOT NULL,
    "caption" TEXT NOT NULL DEFAULT '',
    "uploaded_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "property_images_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."property_contacts" (
    "id" UUID NOT NULL,
    "property_id" UUID NOT NULL,
    "contact_type" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT,
    "phone" TEXT,
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "property_contacts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."landlord_property_links" (
    "id" UUID NOT NULL,
    "landlord_id" UUID NOT NULL,
    "property_id" UUID NOT NULL,
    "ownership_share" DECIMAL(5,2) NOT NULL DEFAULT 100.00,
    "valid_from" DATE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "valid_to" DATE,
    "is_primary" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "landlord_property_links_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."units" (
    "id" UUID NOT NULL,
    "company_id" UUID NOT NULL,
    "property_id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "unit_number" TEXT NOT NULL,
    "floor" TEXT NOT NULL DEFAULT 'Ground',
    "type" "public"."UnitRoomType" NOT NULL DEFAULT 'ONE_BED_FLAT',
    "bedrooms" INTEGER NOT NULL DEFAULT 1,
    "bathrooms" INTEGER NOT NULL DEFAULT 1,
    "monthly_rent" DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    "target_rent" DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    "current_rent" DECIMAL(12,2),
    "deposit_amount" DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    "void_since" DATE,
    "status" "public"."UnitStatus" NOT NULL DEFAULT 'AVAILABLE',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "units_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."tenants" (
    "id" UUID NOT NULL,
    "company_id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "property_id" UUID,
    "unit_code" TEXT NOT NULL DEFAULT '',
    "code" TEXT NOT NULL,
    "first_name" TEXT NOT NULL,
    "last_name" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "type" "public"."TenantType" NOT NULL DEFAULT 'PRIVATE',
    "council_name" TEXT,
    "council_placement_ref" TEXT,
    "council_officer_name" TEXT,
    "council_officer_email" TEXT,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "emergency_contact_name" TEXT,
    "emergency_contact_phone" TEXT,
    "date_of_birth" DATE,
    "right_to_rent_verified" BOOLEAN NOT NULL DEFAULT false,
    "guarantor_name" TEXT,
    "guarantor_contact" TEXT,
    "move_in_date" DATE,
    "monthly_rent" DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    "balance" DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    "status" "public"."TenantStatus" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "tenants_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."leases" (
    "id" UUID NOT NULL,
    "company_id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "property_id" UUID NOT NULL,
    "unit_id" UUID NOT NULL,
    "landlord_id" UUID,
    "primary_tenant_id" UUID NOT NULL,
    "lease_number" TEXT NOT NULL,
    "tenancy_type" "public"."TenancyType" NOT NULL DEFAULT 'PRIVATE_AST',
    "start_date" DATE NOT NULL,
    "end_date" DATE NOT NULL,
    "rent_amount" DECIMAL(12,2) NOT NULL,
    "rent_frequency" "public"."RentFrequency" NOT NULL DEFAULT 'MONTHLY',
    "deposit_amount" DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    "deposit_scheme" "public"."DepositScheme" NOT NULL DEFAULT 'DPS',
    "deposit_scheme_ref" TEXT,
    "status" "public"."LeaseStatus" NOT NULL DEFAULT 'ACTIVE',
    "e_sign_status" "public"."ESignStatus" NOT NULL DEFAULT 'NONE',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "leases_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."lease_tenants" (
    "lease_id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "tenant_role" TEXT NOT NULL DEFAULT 'Primary',
    "is_primary" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "lease_tenants_pkey" PRIMARY KEY ("lease_id","tenant_id")
);

-- CreateTable
CREATE TABLE "public"."occupancy_history" (
    "id" UUID NOT NULL,
    "unit_id" UUID NOT NULL,
    "property_id" UUID NOT NULL,
    "lease_id" UUID,
    "tenant_id" UUID,
    "status" TEXT NOT NULL,
    "start_date" DATE NOT NULL,
    "end_date" DATE,
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "occupancy_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."key_records" (
    "id" UUID NOT NULL,
    "company_id" UUID NOT NULL,
    "property_id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "key_tag" TEXT NOT NULL,
    "key_type" "public"."KeyType" NOT NULL DEFAULT 'MASTER_SET',
    "holder_name" TEXT,
    "holder_role" TEXT,
    "linked_maintenance_job_id" UUID,
    "signed_out_at" TIMESTAMPTZ(6),
    "due_back_at" TIMESTAMPTZ(6),
    "status" "public"."KeyStatus" NOT NULL DEFAULT 'IN_OFFICE',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "key_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."key_movement_logs" (
    "id" UUID NOT NULL,
    "key_record_id" UUID NOT NULL,
    "action" "public"."KeyAction" NOT NULL,
    "holder_name" TEXT,
    "holder_role" TEXT,
    "linked_job_ref" TEXT,
    "received_by_user_id" UUID,
    "due_back_at" TIMESTAMPTZ(6),
    "occurred_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "notes" TEXT,

    CONSTRAINT "key_movement_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."invoices" (
    "id" UUID NOT NULL,
    "company_id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "property_id" UUID NOT NULL,
    "unit_id" UUID,
    "lease_id" UUID,
    "tenant_id" UUID,
    "landlord_id" UUID,
    "invoice_number" TEXT NOT NULL,
    "invoice_type" "public"."InvoiceType" NOT NULL DEFAULT 'RENT',
    "payer_type" "public"."PayerType" NOT NULL DEFAULT 'TENANT',
    "payer_name" TEXT NOT NULL,
    "period_start" DATE,
    "period_end" DATE,
    "issue_date" DATE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "due_date" DATE NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'GBP',
    "subtotal" DECIMAL(12,2) NOT NULL,
    "tax_total" DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    "total" DECIMAL(12,2) NOT NULL,
    "amount_paid" DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    "payment_method" "public"."PaymentMethod" NOT NULL DEFAULT 'BANK_TRANSFER',
    "status" "public"."InvoiceStatus" NOT NULL DEFAULT 'PENDING',
    "paid_date" DATE,
    "last_reminder_sent_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "invoices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."invoice_items" (
    "id" UUID NOT NULL,
    "invoice_id" UUID NOT NULL,
    "description" TEXT NOT NULL,
    "quantity" DECIMAL(10,2) NOT NULL DEFAULT 1.00,
    "unit_price" DECIMAL(12,2) NOT NULL,
    "tax_rate" DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    "line_total" DECIMAL(12,2) NOT NULL,
    "account_code" TEXT,

    CONSTRAINT "invoice_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."payments" (
    "id" UUID NOT NULL,
    "company_id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "payment_reference" TEXT NOT NULL,
    "payer_type" "public"."PayerType" NOT NULL,
    "payer_id" UUID,
    "payer_name" TEXT NOT NULL,
    "paid_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "amount" DECIMAL(12,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'GBP',
    "method" "public"."PaymentMethod" NOT NULL,
    "external_reference" TEXT,
    "idempotency_key" TEXT,
    "status" "public"."PaymentRecordStatus" NOT NULL DEFAULT 'RECORDED',
    "recorded_by_user_id" UUID,
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."payment_allocations" (
    "id" UUID NOT NULL,
    "payment_id" UUID NOT NULL,
    "invoice_id" UUID NOT NULL,
    "allocated_amount" DECIMAL(12,2) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "payment_allocations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."landlord_payouts" (
    "id" UUID NOT NULL,
    "company_id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "landlord_id" UUID NOT NULL,
    "property_id" UUID,
    "reference" TEXT NOT NULL,
    "period" TEXT NOT NULL,
    "period_start" DATE NOT NULL,
    "period_end" DATE NOT NULL,
    "gross_amount" DECIMAL(12,2) NOT NULL,
    "management_fee" DECIMAL(12,2) NOT NULL,
    "deductions" DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    "net_amount" DECIMAL(12,2) NOT NULL,
    "scheduled_date" DATE NOT NULL,
    "status" "public"."PayoutStatus" NOT NULL DEFAULT 'SCHEDULED',
    "approved_by_user_id" UUID,
    "approved_at" TIMESTAMPTZ(6),
    "paid_at" TIMESTAMPTZ(6),
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "landlord_payouts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."expenses" (
    "id" UUID NOT NULL,
    "company_id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "property_id" UUID,
    "maintenance_job_id" UUID,
    "contractor_id" UUID,
    "reference" TEXT NOT NULL,
    "category" "public"."ExpenseCategory" NOT NULL,
    "vendor_name" TEXT NOT NULL,
    "incurred_at" DATE NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'GBP',
    "rechargeable_to_landlord" BOOLEAN NOT NULL DEFAULT false,
    "status" "public"."ExpenseStatus" NOT NULL DEFAULT 'PENDING_APPROVAL',
    "description" TEXT NOT NULL,
    "created_by_user_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "expenses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."financial_transactions" (
    "id" UUID NOT NULL,
    "company_id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "transaction_type" "public"."LedgerTransactionType" NOT NULL,
    "source_type" TEXT NOT NULL,
    "source_id" UUID NOT NULL,
    "debit_amount" DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    "credit_amount" DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    "currency" TEXT NOT NULL DEFAULT 'GBP',
    "posted_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reversal_of_id" UUID,
    "description" TEXT,
    "created_by_user_id" UUID,

    CONSTRAINT "financial_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."contractors" (
    "id" UUID NOT NULL,
    "company_id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "company_name" TEXT NOT NULL,
    "contact_name" TEXT NOT NULL,
    "trade" "public"."ContractorTrade" NOT NULL DEFAULT 'GENERAL_MAINTENANCE',
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "branch_coverage" TEXT NOT NULL DEFAULT 'All London Branches',
    "hourly_rate" DECIMAL(12,2) NOT NULL DEFAULT 65.00,
    "insurance_expiry" DATE,
    "rating" DECIMAL(3,2) NOT NULL DEFAULT 4.50,
    "status" "public"."ContractorStatus" NOT NULL DEFAULT 'APPROVED',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "contractors_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."maintenance_jobs" (
    "id" UUID NOT NULL,
    "company_id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "property_id" UUID,
    "unit_id" UUID,
    "landlord_id" UUID,
    "inspection_id" UUID,
    "contractor_id" UUID,
    "assigned_user_id" UUID,
    "job_number" TEXT NOT NULL,
    "external_source" TEXT,
    "external_item_id" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "reported_by" TEXT NOT NULL DEFAULT 'Staff',
    "reported_contact_email" TEXT,
    "reported_at" DATE,
    "reported_to_landlord_raw" TEXT,
    "reported_to_landlord" BOOLEAN NOT NULL DEFAULT false,
    "quote_amount_raw" TEXT,
    "quote_amount" DECIMAL(12,2),
    "landlord_signoff_status" "public"."LandlordSignoffStatus" NOT NULL DEFAULT 'NOT_REQUIRED',
    "category" "public"."MaintenanceCategory" NOT NULL DEFAULT 'GENERAL_REPAIRS',
    "priority" "public"."MaintenancePriority" NOT NULL DEFAULT 'MEDIUM',
    "status" "public"."MaintenanceStatus" NOT NULL DEFAULT 'OPEN',
    "completion_status_raw" TEXT,
    "scheduled_start" DATE,
    "scheduled_end" DATE,
    "organised_by" "public"."OrganisedBy" NOT NULL DEFAULT 'UNASSIGNED',
    "completed_at" DATE,
    "payment_responsibility" "public"."PaymentResponsibility" NOT NULL DEFAULT 'TBC',
    "payment_responsibility_raw" TEXT,
    "estimated_cost" DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    "final_invoice_amount" DECIMAL(12,2),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "maintenance_jobs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."maintenance_updates" (
    "id" UUID NOT NULL,
    "maintenance_job_id" UUID NOT NULL,
    "author_user_id" UUID,
    "author_name_snapshot" TEXT NOT NULL,
    "content_type" TEXT NOT NULL DEFAULT 'Update',
    "content" TEXT NOT NULL,
    "likes_count" INTEGER NOT NULL DEFAULT 0,
    "source_post_id" TEXT,
    "parent_post_id" TEXT,
    "parent_update_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "maintenance_updates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."maintenance_attachments" (
    "id" UUID NOT NULL,
    "maintenance_job_id" UUID NOT NULL,
    "update_id" UUID,
    "document_id" UUID,
    "external_asset_id" TEXT,
    "category" TEXT NOT NULL DEFAULT 'Evidence',
    "uploaded_by_user_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "maintenance_attachments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."maintenance_quotes" (
    "id" UUID NOT NULL,
    "maintenance_job_id" UUID NOT NULL,
    "contractor_id" UUID,
    "quote_reference" TEXT NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'GBP',
    "received_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "approved_at" TIMESTAMPTZ(6),
    "approved_by_user_id" UUID,
    "status" "public"."QuoteStatus" NOT NULL DEFAULT 'PENDING',
    "notes" TEXT,

    CONSTRAINT "maintenance_quotes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."maintenance_approvals" (
    "id" UUID NOT NULL,
    "maintenance_job_id" UUID NOT NULL,
    "approval_type" "public"."MaintenanceApprovalType" NOT NULL,
    "requested_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "decided_at" TIMESTAMPTZ(6),
    "decision" "public"."ApprovalDecision" NOT NULL DEFAULT 'PENDING',
    "decision_by" TEXT,
    "notes" TEXT,

    CONSTRAINT "maintenance_approvals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."compliance_types" (
    "id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "default_validity_days" INTEGER NOT NULL DEFAULT 365,
    "reminder_policy_json" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "compliance_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."compliance_records" (
    "id" UUID NOT NULL,
    "company_id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "property_id" UUID NOT NULL,
    "unit_id" UUID,
    "compliance_type_id" UUID NOT NULL,
    "certificate_type" TEXT NOT NULL,
    "certificate_number" TEXT NOT NULL,
    "reference_number" TEXT,
    "issued_at" DATE,
    "expires_at" DATE,
    "provider" TEXT NOT NULL DEFAULT '',
    "epc_rating" TEXT,
    "status" "public"."ComplianceStatus" NOT NULL DEFAULT 'VALID',
    "document_id" UUID,
    "document_name" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "compliance_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."compliance_reminder_logs" (
    "id" UUID NOT NULL,
    "compliance_record_id" UUID NOT NULL,
    "reminder_window_days" INTEGER NOT NULL,
    "channel" "public"."NotificationChannel" NOT NULL DEFAULT 'IN_APP',
    "sent_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "compliance_reminder_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."inspections" (
    "id" UUID NOT NULL,
    "company_id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "property_id" UUID NOT NULL,
    "unit_id" UUID,
    "reference" TEXT NOT NULL,
    "type" "public"."InspectionType" NOT NULL DEFAULT 'ROUTINE_QUARTERLY',
    "inspector_user_id" UUID,
    "inspector_name" TEXT NOT NULL,
    "scheduled_at" DATE NOT NULL,
    "completed_at" DATE,
    "tenant_present" BOOLEAN NOT NULL DEFAULT false,
    "overall_condition" TEXT,
    "checklist_json" JSONB,
    "findings_count" INTEGER NOT NULL DEFAULT 0,
    "summary" TEXT NOT NULL DEFAULT '',
    "next_due_date" DATE,
    "status" "public"."InspectionStatus" NOT NULL DEFAULT 'SCHEDULED',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "inspections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."documents" (
    "id" UUID NOT NULL,
    "company_id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "provider" "public"."StorageProvider" NOT NULL DEFAULT 'GOOGLE_DRIVE',
    "provider_account_id" TEXT,
    "provider_file_id" TEXT NOT NULL,
    "provider_folder_id" TEXT,
    "name" TEXT NOT NULL,
    "mime_type" TEXT NOT NULL DEFAULT 'application/pdf',
    "file_type" TEXT NOT NULL DEFAULT 'PDF',
    "size_bytes" INTEGER NOT NULL DEFAULT 0,
    "file_size_label" TEXT NOT NULL DEFAULT '0 KB',
    "checksum" TEXT,
    "web_view_url" TEXT,
    "owner_type" "public"."DocumentOwnerType" NOT NULL DEFAULT 'PROPERTY',
    "owner_id" UUID,
    "property_id" UUID,
    "entity_reference" TEXT NOT NULL DEFAULT '',
    "category" "public"."DocumentCategory" NOT NULL DEFAULT 'LEASE_AGREEMENT',
    "is_confidential" BOOLEAN NOT NULL DEFAULT false,
    "visibility" "public"."DocumentVisibility" NOT NULL DEFAULT 'STANDARD',
    "uploaded_by_user_id" UUID,
    "uploaded_by_name" TEXT NOT NULL DEFAULT 'System',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."document_access_logs" (
    "id" UUID NOT NULL,
    "document_id" UUID NOT NULL,
    "actor_user_id" UUID,
    "action" "public"."DocumentAccessAction" NOT NULL,
    "ip" TEXT,
    "user_agent" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "document_access_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."integration_connections" (
    "id" UUID NOT NULL,
    "company_id" UUID NOT NULL,
    "provider" "public"."IntegrationProvider" NOT NULL,
    "account_email" TEXT NOT NULL,
    "external_account_id" TEXT,
    "status" "public"."IntegrationStatus" NOT NULL DEFAULT 'DISCONNECTED',
    "connected_by_user_id" UUID,
    "connected_at" TIMESTAMPTZ(6),
    "token_secret_ref" TEXT,
    "metadata_json" JSONB,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "integration_connections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."external_agreements" (
    "id" UUID NOT NULL,
    "company_id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "provider" TEXT NOT NULL DEFAULT 'ADOBE_SIGN',
    "agreement_id" TEXT NOT NULL,
    "entity_type" TEXT NOT NULL,
    "entity_id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "signers_json" JSONB NOT NULL,
    "status" "public"."ESignStatus" NOT NULL DEFAULT 'DRAFT',
    "idempotency_key" TEXT,
    "sent_at" TIMESTAMPTZ(6),
    "signed_at" TIMESTAMPTZ(6),
    "cancelled_at" TIMESTAMPTZ(6),
    "signed_document_id" UUID,
    "created_by_user_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "external_agreements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."webhook_events" (
    "id" UUID NOT NULL,
    "provider" TEXT NOT NULL,
    "external_event_id" TEXT NOT NULL,
    "event_type" TEXT NOT NULL,
    "payload_json" JSONB NOT NULL,
    "signature_valid" BOOLEAN NOT NULL DEFAULT false,
    "received_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processed_at" TIMESTAMPTZ(6),
    "status" "public"."WebhookStatus" NOT NULL DEFAULT 'RECEIVED',
    "error" TEXT,

    CONSTRAINT "webhook_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."background_jobs" (
    "id" UUID NOT NULL,
    "company_id" UUID,
    "job_type" "public"."JobType" NOT NULL,
    "payload_json" JSONB NOT NULL,
    "status" "public"."JobStatus" NOT NULL DEFAULT 'QUEUED',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "run_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" TIMESTAMPTZ(6),
    "result_json" JSONB,
    "last_error" TEXT,
    "created_by_user_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "background_jobs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."notifications" (
    "id" UUID NOT NULL,
    "company_id" UUID NOT NULL,
    "branch_id" UUID,
    "user_id" UUID,
    "channel" "public"."NotificationChannel" NOT NULL DEFAULT 'IN_APP',
    "template_code" TEXT,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "category" "public"."NotificationCategory" NOT NULL DEFAULT 'SYSTEM',
    "severity" "public"."NotificationSeverity" NOT NULL DEFAULT 'INFO',
    "href" TEXT NOT NULL DEFAULT '/dashboard',
    "related_entity_type" TEXT,
    "related_entity_id" UUID,
    "status" "public"."NotificationStatus" NOT NULL DEFAULT 'SENT',
    "sent_at" TIMESTAMPTZ(6) DEFAULT CURRENT_TIMESTAMP,
    "read_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."integration_sync_logs" (
    "id" UUID NOT NULL,
    "provider" TEXT NOT NULL,
    "operation" TEXT NOT NULL,
    "entity_type" TEXT NOT NULL,
    "entity_id" TEXT,
    "status" TEXT NOT NULL,
    "started_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finished_at" TIMESTAMPTZ(6),
    "error" TEXT,
    "details_json" JSONB,

    CONSTRAINT "integration_sync_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "branches_company_id_status_idx" ON "public"."branches"("company_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "branches_company_id_code_key" ON "public"."branches"("company_id", "code");

-- CreateIndex
CREATE UNIQUE INDEX "users_employee_code_key" ON "public"."users"("employee_code");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "public"."users"("email");

-- CreateIndex
CREATE INDEX "users_company_id_status_idx" ON "public"."users"("company_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "sessions_token_hash_key" ON "public"."sessions"("token_hash");

-- CreateIndex
CREATE INDEX "sessions_user_id_expires_at_idx" ON "public"."sessions"("user_id", "expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "password_reset_tokens_token_hash_key" ON "public"."password_reset_tokens"("token_hash");

-- CreateIndex
CREATE INDEX "password_reset_tokens_user_id_idx" ON "public"."password_reset_tokens"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "roles_code_key" ON "public"."roles"("code");

-- CreateIndex
CREATE UNIQUE INDEX "permissions_code_key" ON "public"."permissions"("code");

-- CreateIndex
CREATE INDEX "permissions_module_idx" ON "public"."permissions"("module");

-- CreateIndex
CREATE INDEX "user_roles_user_id_company_id_idx" ON "public"."user_roles"("user_id", "company_id");

-- CreateIndex
CREATE UNIQUE INDEX "user_roles_user_id_role_id_company_id_branch_id_key" ON "public"."user_roles"("user_id", "role_id", "company_id", "branch_id");

-- CreateIndex
CREATE INDEX "user_branches_branch_id_idx" ON "public"."user_branches"("branch_id");

-- CreateIndex
CREATE UNIQUE INDEX "user_branches_user_id_branch_id_key" ON "public"."user_branches"("user_id", "branch_id");

-- CreateIndex
CREATE INDEX "audit_logs_company_id_created_at_idx" ON "public"."audit_logs"("company_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "audit_logs_entity_type_entity_id_idx" ON "public"."audit_logs"("entity_type", "entity_id");

-- CreateIndex
CREATE INDEX "audit_logs_actor_user_id_created_at_idx" ON "public"."audit_logs"("actor_user_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "landlords_company_id_branch_id_status_idx" ON "public"."landlords"("company_id", "branch_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "landlords_company_id_code_key" ON "public"."landlords"("company_id", "code");

-- CreateIndex
CREATE INDEX "properties_branch_id_portfolio_status_occupancy_status_idx" ON "public"."properties"("branch_id", "portfolio_status", "occupancy_status");

-- CreateIndex
CREATE INDEX "properties_postcode_idx" ON "public"."properties"("postcode");

-- CreateIndex
CREATE INDEX "properties_classification_idx" ON "public"."properties"("classification");

-- CreateIndex
CREATE UNIQUE INDEX "properties_company_id_code_key" ON "public"."properties"("company_id", "code");

-- CreateIndex
CREATE UNIQUE INDEX "properties_company_id_property_id_number_key" ON "public"."properties"("company_id", "property_id_number");

-- CreateIndex
CREATE INDEX "property_images_property_id_idx" ON "public"."property_images"("property_id");

-- CreateIndex
CREATE INDEX "property_contacts_property_id_idx" ON "public"."property_contacts"("property_id");

-- CreateIndex
CREATE INDEX "landlord_property_links_property_id_valid_from_idx" ON "public"."landlord_property_links"("property_id", "valid_from");

-- CreateIndex
CREATE INDEX "landlord_property_links_landlord_id_idx" ON "public"."landlord_property_links"("landlord_id");

-- CreateIndex
CREATE INDEX "units_branch_id_status_idx" ON "public"."units"("branch_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "units_property_id_unit_number_key" ON "public"."units"("property_id", "unit_number");

-- CreateIndex
CREATE INDEX "tenants_branch_id_status_type_idx" ON "public"."tenants"("branch_id", "status", "type");

-- CreateIndex
CREATE INDEX "tenants_full_name_idx" ON "public"."tenants"("full_name");

-- CreateIndex
CREATE INDEX "tenants_council_placement_ref_idx" ON "public"."tenants"("council_placement_ref");

-- CreateIndex
CREATE UNIQUE INDEX "tenants_company_id_code_key" ON "public"."tenants"("company_id", "code");

-- CreateIndex
CREATE INDEX "leases_branch_id_status_end_date_idx" ON "public"."leases"("branch_id", "status", "end_date");

-- CreateIndex
CREATE INDEX "leases_unit_id_idx" ON "public"."leases"("unit_id");

-- CreateIndex
CREATE UNIQUE INDEX "leases_company_id_lease_number_key" ON "public"."leases"("company_id", "lease_number");

-- CreateIndex
CREATE INDEX "occupancy_history_unit_id_start_date_idx" ON "public"."occupancy_history"("unit_id", "start_date" DESC);

-- CreateIndex
CREATE INDEX "key_records_branch_id_status_due_back_at_idx" ON "public"."key_records"("branch_id", "status", "due_back_at");

-- CreateIndex
CREATE UNIQUE INDEX "key_records_company_id_key_tag_key" ON "public"."key_records"("company_id", "key_tag");

-- CreateIndex
CREATE INDEX "key_movement_logs_key_record_id_occurred_at_idx" ON "public"."key_movement_logs"("key_record_id", "occurred_at" DESC);

-- CreateIndex
CREATE INDEX "invoices_branch_id_status_due_date_idx" ON "public"."invoices"("branch_id", "status", "due_date");

-- CreateIndex
CREATE INDEX "invoices_property_id_idx" ON "public"."invoices"("property_id");

-- CreateIndex
CREATE UNIQUE INDEX "invoices_company_id_invoice_number_key" ON "public"."invoices"("company_id", "invoice_number");

-- CreateIndex
CREATE INDEX "invoice_items_invoice_id_idx" ON "public"."invoice_items"("invoice_id");

-- CreateIndex
CREATE UNIQUE INDEX "payments_payment_reference_key" ON "public"."payments"("payment_reference");

-- CreateIndex
CREATE UNIQUE INDEX "payments_idempotency_key_key" ON "public"."payments"("idempotency_key");

-- CreateIndex
CREATE INDEX "payments_branch_id_paid_at_idx" ON "public"."payments"("branch_id", "paid_at" DESC);

-- CreateIndex
CREATE INDEX "payment_allocations_payment_id_idx" ON "public"."payment_allocations"("payment_id");

-- CreateIndex
CREATE INDEX "payment_allocations_invoice_id_idx" ON "public"."payment_allocations"("invoice_id");

-- CreateIndex
CREATE INDEX "landlord_payouts_branch_id_status_scheduled_date_idx" ON "public"."landlord_payouts"("branch_id", "status", "scheduled_date");

-- CreateIndex
CREATE UNIQUE INDEX "landlord_payouts_company_id_reference_key" ON "public"."landlord_payouts"("company_id", "reference");

-- CreateIndex
CREATE INDEX "expenses_branch_id_status_incurred_at_idx" ON "public"."expenses"("branch_id", "status", "incurred_at");

-- CreateIndex
CREATE UNIQUE INDEX "expenses_company_id_reference_key" ON "public"."expenses"("company_id", "reference");

-- CreateIndex
CREATE INDEX "financial_transactions_company_id_branch_id_posted_at_idx" ON "public"."financial_transactions"("company_id", "branch_id", "posted_at" DESC);

-- CreateIndex
CREATE INDEX "financial_transactions_source_type_source_id_idx" ON "public"."financial_transactions"("source_type", "source_id");

-- CreateIndex
CREATE INDEX "contractors_company_id_status_trade_idx" ON "public"."contractors"("company_id", "status", "trade");

-- CreateIndex
CREATE UNIQUE INDEX "contractors_company_id_code_key" ON "public"."contractors"("company_id", "code");

-- CreateIndex
CREATE UNIQUE INDEX "maintenance_jobs_external_item_id_key" ON "public"."maintenance_jobs"("external_item_id");

-- CreateIndex
CREATE INDEX "maintenance_jobs_branch_id_status_priority_idx" ON "public"."maintenance_jobs"("branch_id", "status", "priority");

-- CreateIndex
CREATE INDEX "maintenance_jobs_property_id_idx" ON "public"."maintenance_jobs"("property_id");

-- CreateIndex
CREATE INDEX "maintenance_jobs_contractor_id_idx" ON "public"."maintenance_jobs"("contractor_id");

-- CreateIndex
CREATE UNIQUE INDEX "maintenance_jobs_company_id_job_number_key" ON "public"."maintenance_jobs"("company_id", "job_number");

-- CreateIndex
CREATE UNIQUE INDEX "maintenance_updates_source_post_id_key" ON "public"."maintenance_updates"("source_post_id");

-- CreateIndex
CREATE INDEX "maintenance_updates_maintenance_job_id_created_at_idx" ON "public"."maintenance_updates"("maintenance_job_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "maintenance_attachments_maintenance_job_id_idx" ON "public"."maintenance_attachments"("maintenance_job_id");

-- CreateIndex
CREATE INDEX "maintenance_quotes_maintenance_job_id_idx" ON "public"."maintenance_quotes"("maintenance_job_id");

-- CreateIndex
CREATE INDEX "maintenance_approvals_maintenance_job_id_approval_type_idx" ON "public"."maintenance_approvals"("maintenance_job_id", "approval_type");

-- CreateIndex
CREATE UNIQUE INDEX "compliance_types_code_key" ON "public"."compliance_types"("code");

-- CreateIndex
CREATE INDEX "compliance_records_branch_id_status_expires_at_idx" ON "public"."compliance_records"("branch_id", "status", "expires_at");

-- CreateIndex
CREATE INDEX "compliance_records_property_id_idx" ON "public"."compliance_records"("property_id");

-- CreateIndex
CREATE UNIQUE INDEX "compliance_reminder_logs_compliance_record_id_reminder_wind_key" ON "public"."compliance_reminder_logs"("compliance_record_id", "reminder_window_days");

-- CreateIndex
CREATE INDEX "inspections_branch_id_status_scheduled_at_idx" ON "public"."inspections"("branch_id", "status", "scheduled_at");

-- CreateIndex
CREATE UNIQUE INDEX "inspections_company_id_reference_key" ON "public"."inspections"("company_id", "reference");

-- CreateIndex
CREATE INDEX "documents_branch_id_category_is_confidential_idx" ON "public"."documents"("branch_id", "category", "is_confidential");

-- CreateIndex
CREATE INDEX "documents_owner_type_owner_id_idx" ON "public"."documents"("owner_type", "owner_id");

-- CreateIndex
CREATE INDEX "documents_provider_provider_file_id_idx" ON "public"."documents"("provider", "provider_file_id");

-- CreateIndex
CREATE INDEX "document_access_logs_document_id_created_at_idx" ON "public"."document_access_logs"("document_id", "created_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "integration_connections_company_id_provider_key" ON "public"."integration_connections"("company_id", "provider");

-- CreateIndex
CREATE UNIQUE INDEX "external_agreements_agreement_id_key" ON "public"."external_agreements"("agreement_id");

-- CreateIndex
CREATE UNIQUE INDEX "external_agreements_idempotency_key_key" ON "public"."external_agreements"("idempotency_key");

-- CreateIndex
CREATE INDEX "external_agreements_entity_type_entity_id_idx" ON "public"."external_agreements"("entity_type", "entity_id");

-- CreateIndex
CREATE INDEX "external_agreements_branch_id_status_idx" ON "public"."external_agreements"("branch_id", "status");

-- CreateIndex
CREATE INDEX "webhook_events_provider_status_received_at_idx" ON "public"."webhook_events"("provider", "status", "received_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "webhook_events_provider_external_event_id_key" ON "public"."webhook_events"("provider", "external_event_id");

-- CreateIndex
CREATE INDEX "background_jobs_status_run_at_idx" ON "public"."background_jobs"("status", "run_at");

-- CreateIndex
CREATE INDEX "notifications_company_id_user_id_read_at_idx" ON "public"."notifications"("company_id", "user_id", "read_at");

-- CreateIndex
CREATE INDEX "notifications_created_at_idx" ON "public"."notifications"("created_at" DESC);

-- CreateIndex
CREATE INDEX "integration_sync_logs_provider_started_at_idx" ON "public"."integration_sync_logs"("provider", "started_at" DESC);

-- AddForeignKey
ALTER TABLE "public"."branches" ADD CONSTRAINT "branches_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."branches" ADD CONSTRAINT "branches_manager_user_id_fkey" FOREIGN KEY ("manager_user_id") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."users" ADD CONSTRAINT "users_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."sessions" ADD CONSTRAINT "sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."password_reset_tokens" ADD CONSTRAINT "password_reset_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."role_permissions" ADD CONSTRAINT "role_permissions_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "public"."roles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."role_permissions" ADD CONSTRAINT "role_permissions_permission_id_fkey" FOREIGN KEY ("permission_id") REFERENCES "public"."permissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."user_roles" ADD CONSTRAINT "user_roles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."user_roles" ADD CONSTRAINT "user_roles_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "public"."roles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."user_roles" ADD CONSTRAINT "user_roles_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."user_roles" ADD CONSTRAINT "user_roles_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."user_branches" ADD CONSTRAINT "user_branches_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."user_branches" ADD CONSTRAINT "user_branches_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."audit_logs" ADD CONSTRAINT "audit_logs_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."audit_logs" ADD CONSTRAINT "audit_logs_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."audit_logs" ADD CONSTRAINT "audit_logs_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."landlords" ADD CONSTRAINT "landlords_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."landlords" ADD CONSTRAINT "landlords_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."properties" ADD CONSTRAINT "properties_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."properties" ADD CONSTRAINT "properties_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."properties" ADD CONSTRAINT "properties_landlord_id_fkey" FOREIGN KEY ("landlord_id") REFERENCES "public"."landlords"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."properties" ADD CONSTRAINT "properties_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."property_images" ADD CONSTRAINT "property_images_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."property_images" ADD CONSTRAINT "property_images_document_id_fkey" FOREIGN KEY ("document_id") REFERENCES "public"."documents"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."property_contacts" ADD CONSTRAINT "property_contacts_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."landlord_property_links" ADD CONSTRAINT "landlord_property_links_landlord_id_fkey" FOREIGN KEY ("landlord_id") REFERENCES "public"."landlords"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."landlord_property_links" ADD CONSTRAINT "landlord_property_links_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."units" ADD CONSTRAINT "units_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."units" ADD CONSTRAINT "units_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."units" ADD CONSTRAINT "units_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."tenants" ADD CONSTRAINT "tenants_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."tenants" ADD CONSTRAINT "tenants_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."tenants" ADD CONSTRAINT "tenants_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."leases" ADD CONSTRAINT "leases_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."leases" ADD CONSTRAINT "leases_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."leases" ADD CONSTRAINT "leases_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."leases" ADD CONSTRAINT "leases_unit_id_fkey" FOREIGN KEY ("unit_id") REFERENCES "public"."units"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."leases" ADD CONSTRAINT "leases_landlord_id_fkey" FOREIGN KEY ("landlord_id") REFERENCES "public"."landlords"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."leases" ADD CONSTRAINT "leases_primary_tenant_id_fkey" FOREIGN KEY ("primary_tenant_id") REFERENCES "public"."tenants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."lease_tenants" ADD CONSTRAINT "lease_tenants_lease_id_fkey" FOREIGN KEY ("lease_id") REFERENCES "public"."leases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."lease_tenants" ADD CONSTRAINT "lease_tenants_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."occupancy_history" ADD CONSTRAINT "occupancy_history_unit_id_fkey" FOREIGN KEY ("unit_id") REFERENCES "public"."units"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."occupancy_history" ADD CONSTRAINT "occupancy_history_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."occupancy_history" ADD CONSTRAINT "occupancy_history_lease_id_fkey" FOREIGN KEY ("lease_id") REFERENCES "public"."leases"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."occupancy_history" ADD CONSTRAINT "occupancy_history_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."key_records" ADD CONSTRAINT "key_records_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."key_records" ADD CONSTRAINT "key_records_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."key_records" ADD CONSTRAINT "key_records_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."key_records" ADD CONSTRAINT "key_records_linked_maintenance_job_id_fkey" FOREIGN KEY ("linked_maintenance_job_id") REFERENCES "public"."maintenance_jobs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."key_movement_logs" ADD CONSTRAINT "key_movement_logs_key_record_id_fkey" FOREIGN KEY ("key_record_id") REFERENCES "public"."key_records"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."key_movement_logs" ADD CONSTRAINT "key_movement_logs_received_by_user_id_fkey" FOREIGN KEY ("received_by_user_id") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."invoices" ADD CONSTRAINT "invoices_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."invoices" ADD CONSTRAINT "invoices_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."invoices" ADD CONSTRAINT "invoices_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."invoices" ADD CONSTRAINT "invoices_unit_id_fkey" FOREIGN KEY ("unit_id") REFERENCES "public"."units"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."invoices" ADD CONSTRAINT "invoices_lease_id_fkey" FOREIGN KEY ("lease_id") REFERENCES "public"."leases"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."invoices" ADD CONSTRAINT "invoices_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."invoices" ADD CONSTRAINT "invoices_landlord_id_fkey" FOREIGN KEY ("landlord_id") REFERENCES "public"."landlords"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."invoice_items" ADD CONSTRAINT "invoice_items_invoice_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "public"."invoices"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."payments" ADD CONSTRAINT "payments_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."payments" ADD CONSTRAINT "payments_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."payments" ADD CONSTRAINT "payments_recorded_by_user_id_fkey" FOREIGN KEY ("recorded_by_user_id") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."payment_allocations" ADD CONSTRAINT "payment_allocations_payment_id_fkey" FOREIGN KEY ("payment_id") REFERENCES "public"."payments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."payment_allocations" ADD CONSTRAINT "payment_allocations_invoice_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "public"."invoices"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."landlord_payouts" ADD CONSTRAINT "landlord_payouts_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."landlord_payouts" ADD CONSTRAINT "landlord_payouts_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."landlord_payouts" ADD CONSTRAINT "landlord_payouts_landlord_id_fkey" FOREIGN KEY ("landlord_id") REFERENCES "public"."landlords"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."landlord_payouts" ADD CONSTRAINT "landlord_payouts_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."landlord_payouts" ADD CONSTRAINT "landlord_payouts_approved_by_user_id_fkey" FOREIGN KEY ("approved_by_user_id") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."expenses" ADD CONSTRAINT "expenses_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."expenses" ADD CONSTRAINT "expenses_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."expenses" ADD CONSTRAINT "expenses_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."expenses" ADD CONSTRAINT "expenses_maintenance_job_id_fkey" FOREIGN KEY ("maintenance_job_id") REFERENCES "public"."maintenance_jobs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."expenses" ADD CONSTRAINT "expenses_contractor_id_fkey" FOREIGN KEY ("contractor_id") REFERENCES "public"."contractors"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."expenses" ADD CONSTRAINT "expenses_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."financial_transactions" ADD CONSTRAINT "financial_transactions_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."financial_transactions" ADD CONSTRAINT "financial_transactions_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."financial_transactions" ADD CONSTRAINT "financial_transactions_reversal_of_id_fkey" FOREIGN KEY ("reversal_of_id") REFERENCES "public"."financial_transactions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."financial_transactions" ADD CONSTRAINT "financial_transactions_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."contractors" ADD CONSTRAINT "contractors_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."maintenance_jobs" ADD CONSTRAINT "maintenance_jobs_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."maintenance_jobs" ADD CONSTRAINT "maintenance_jobs_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."maintenance_jobs" ADD CONSTRAINT "maintenance_jobs_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."maintenance_jobs" ADD CONSTRAINT "maintenance_jobs_unit_id_fkey" FOREIGN KEY ("unit_id") REFERENCES "public"."units"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."maintenance_jobs" ADD CONSTRAINT "maintenance_jobs_landlord_id_fkey" FOREIGN KEY ("landlord_id") REFERENCES "public"."landlords"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."maintenance_jobs" ADD CONSTRAINT "maintenance_jobs_inspection_id_fkey" FOREIGN KEY ("inspection_id") REFERENCES "public"."inspections"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."maintenance_jobs" ADD CONSTRAINT "maintenance_jobs_contractor_id_fkey" FOREIGN KEY ("contractor_id") REFERENCES "public"."contractors"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."maintenance_jobs" ADD CONSTRAINT "maintenance_jobs_assigned_user_id_fkey" FOREIGN KEY ("assigned_user_id") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."maintenance_updates" ADD CONSTRAINT "maintenance_updates_maintenance_job_id_fkey" FOREIGN KEY ("maintenance_job_id") REFERENCES "public"."maintenance_jobs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."maintenance_updates" ADD CONSTRAINT "maintenance_updates_author_user_id_fkey" FOREIGN KEY ("author_user_id") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."maintenance_updates" ADD CONSTRAINT "maintenance_updates_parent_update_id_fkey" FOREIGN KEY ("parent_update_id") REFERENCES "public"."maintenance_updates"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."maintenance_attachments" ADD CONSTRAINT "maintenance_attachments_maintenance_job_id_fkey" FOREIGN KEY ("maintenance_job_id") REFERENCES "public"."maintenance_jobs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."maintenance_attachments" ADD CONSTRAINT "maintenance_attachments_update_id_fkey" FOREIGN KEY ("update_id") REFERENCES "public"."maintenance_updates"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."maintenance_attachments" ADD CONSTRAINT "maintenance_attachments_document_id_fkey" FOREIGN KEY ("document_id") REFERENCES "public"."documents"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."maintenance_attachments" ADD CONSTRAINT "maintenance_attachments_uploaded_by_user_id_fkey" FOREIGN KEY ("uploaded_by_user_id") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."maintenance_quotes" ADD CONSTRAINT "maintenance_quotes_maintenance_job_id_fkey" FOREIGN KEY ("maintenance_job_id") REFERENCES "public"."maintenance_jobs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."maintenance_quotes" ADD CONSTRAINT "maintenance_quotes_contractor_id_fkey" FOREIGN KEY ("contractor_id") REFERENCES "public"."contractors"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."maintenance_quotes" ADD CONSTRAINT "maintenance_quotes_approved_by_user_id_fkey" FOREIGN KEY ("approved_by_user_id") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."maintenance_approvals" ADD CONSTRAINT "maintenance_approvals_maintenance_job_id_fkey" FOREIGN KEY ("maintenance_job_id") REFERENCES "public"."maintenance_jobs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."compliance_records" ADD CONSTRAINT "compliance_records_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."compliance_records" ADD CONSTRAINT "compliance_records_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."compliance_records" ADD CONSTRAINT "compliance_records_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."compliance_records" ADD CONSTRAINT "compliance_records_unit_id_fkey" FOREIGN KEY ("unit_id") REFERENCES "public"."units"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."compliance_records" ADD CONSTRAINT "compliance_records_compliance_type_id_fkey" FOREIGN KEY ("compliance_type_id") REFERENCES "public"."compliance_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."compliance_records" ADD CONSTRAINT "compliance_records_document_id_fkey" FOREIGN KEY ("document_id") REFERENCES "public"."documents"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."compliance_reminder_logs" ADD CONSTRAINT "compliance_reminder_logs_compliance_record_id_fkey" FOREIGN KEY ("compliance_record_id") REFERENCES "public"."compliance_records"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."inspections" ADD CONSTRAINT "inspections_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."inspections" ADD CONSTRAINT "inspections_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."inspections" ADD CONSTRAINT "inspections_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."inspections" ADD CONSTRAINT "inspections_unit_id_fkey" FOREIGN KEY ("unit_id") REFERENCES "public"."units"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."inspections" ADD CONSTRAINT "inspections_inspector_user_id_fkey" FOREIGN KEY ("inspector_user_id") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."documents" ADD CONSTRAINT "documents_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."documents" ADD CONSTRAINT "documents_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."documents" ADD CONSTRAINT "documents_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."documents" ADD CONSTRAINT "documents_uploaded_by_user_id_fkey" FOREIGN KEY ("uploaded_by_user_id") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."document_access_logs" ADD CONSTRAINT "document_access_logs_document_id_fkey" FOREIGN KEY ("document_id") REFERENCES "public"."documents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."document_access_logs" ADD CONSTRAINT "document_access_logs_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."integration_connections" ADD CONSTRAINT "integration_connections_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."integration_connections" ADD CONSTRAINT "integration_connections_connected_by_user_id_fkey" FOREIGN KEY ("connected_by_user_id") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."external_agreements" ADD CONSTRAINT "external_agreements_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."external_agreements" ADD CONSTRAINT "external_agreements_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."external_agreements" ADD CONSTRAINT "external_agreements_signed_document_id_fkey" FOREIGN KEY ("signed_document_id") REFERENCES "public"."documents"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."external_agreements" ADD CONSTRAINT "external_agreements_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."background_jobs" ADD CONSTRAINT "background_jobs_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."background_jobs" ADD CONSTRAINT "background_jobs_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."notifications" ADD CONSTRAINT "notifications_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."notifications" ADD CONSTRAINT "notifications_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."notifications" ADD CONSTRAINT "notifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
