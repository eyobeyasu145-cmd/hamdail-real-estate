CREATE TYPE "rental_application_status" AS ENUM ('pending', 'approved', 'rejected');
CREATE TYPE "lease_status" AS ENUM ('active', 'expired', 'terminated');
CREATE TYPE "tenant_request_status" AS ENUM ('pending', 'in_progress', 'resolved', 'rejected');
CREATE TYPE "tenant_appointment_status" AS ENUM ('pending', 'confirmed', 'rejected', 'completed', 'canceled');
CREATE TYPE "tenant_payment_request_status" AS ENUM ('pending', 'approved', 'rejected');
CREATE TYPE "lease_renewal_status" AS ENUM ('pending', 'approved', 'rejected');

CREATE TABLE "rental_applications" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "property_id" UUID NOT NULL,
    "message" TEXT,
    "status" "rental_application_status" NOT NULL DEFAULT 'pending',
    "reviewer_id" UUID,
    "review_note" TEXT,
    "reviewed_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    CONSTRAINT "rental_applications_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "rental_applications_message_length_check" CHECK ("message" IS NULL OR char_length("message") <= 2000),
    CONSTRAINT "rental_applications_review_note_length_check" CHECK ("review_note" IS NULL OR char_length("review_note") <= 2000)
);

CREATE TABLE "leases" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "property_id" UUID NOT NULL,
    "application_id" UUID NOT NULL,
    "created_by_id" UUID NOT NULL,
    "start_date" DATE NOT NULL,
    "end_date" DATE NOT NULL,
    "monthly_rent" DECIMAL(15,2) NOT NULL,
    "payment_due_day" INTEGER NOT NULL DEFAULT 1,
    "status" "lease_status" NOT NULL DEFAULT 'active',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    CONSTRAINT "leases_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "leases_date_range_check" CHECK ("end_date" > "start_date"),
    CONSTRAINT "leases_monthly_rent_check" CHECK ("monthly_rent" > 0),
    CONSTRAINT "leases_payment_due_day_check" CHECK ("payment_due_day" BETWEEN 1 AND 28)
);

CREATE TABLE "lease_renewal_requests" (
    "id" UUID NOT NULL,
    "lease_id" UUID NOT NULL,
    "requested_end_date" DATE NOT NULL,
    "message" TEXT,
    "status" "lease_renewal_status" NOT NULL DEFAULT 'pending',
    "reviewer_id" UUID,
    "review_note" TEXT,
    "reviewed_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    CONSTRAINT "lease_renewal_requests_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "lease_renewal_message_length_check" CHECK ("message" IS NULL OR char_length("message") <= 2000),
    CONSTRAINT "lease_renewal_review_note_length_check" CHECK ("review_note" IS NULL OR char_length("review_note") <= 2000)
);

CREATE TABLE "rent_payment_requests" (
    "id" UUID NOT NULL,
    "lease_id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "period_key" VARCHAR(7) NOT NULL,
    "amount" DECIMAL(15,2) NOT NULL,
    "due_date" DATE NOT NULL,
    "status" "tenant_payment_request_status" NOT NULL DEFAULT 'pending',
    "reviewer_id" UUID,
    "review_note" TEXT,
    "reviewed_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    CONSTRAINT "rent_payment_requests_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "rent_payment_period_key_check" CHECK ("period_key" ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
    CONSTRAINT "rent_payment_amount_check" CHECK ("amount" > 0),
    CONSTRAINT "rent_payment_review_note_length_check" CHECK ("review_note" IS NULL OR char_length("review_note") <= 2000)
);

CREATE TABLE "maintenance_requests" (
    "id" UUID NOT NULL,
    "lease_id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "status" "tenant_request_status" NOT NULL DEFAULT 'pending',
    "reviewer_id" UUID,
    "review_note" TEXT,
    "reviewed_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    CONSTRAINT "maintenance_requests_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "maintenance_title_length_check" CHECK (char_length("title") BETWEEN 3 AND 160),
    CONSTRAINT "maintenance_description_length_check" CHECK (char_length("description") BETWEEN 5 AND 4000),
    CONSTRAINT "maintenance_review_note_length_check" CHECK ("review_note" IS NULL OR char_length("review_note") <= 2000)
);

CREATE TABLE "tenant_appointments" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "property_id" UUID,
    "lease_id" UUID,
    "scheduled_at" TIMESTAMPTZ NOT NULL,
    "purpose" TEXT NOT NULL,
    "status" "tenant_appointment_status" NOT NULL DEFAULT 'pending',
    "reviewer_id" UUID,
    "review_note" TEXT,
    "reviewed_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    CONSTRAINT "tenant_appointments_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "tenant_appointments_location_check" CHECK (num_nonnulls("property_id", "lease_id") = 1),
    CONSTRAINT "tenant_appointments_purpose_length_check" CHECK (char_length("purpose") BETWEEN 5 AND 2000),
    CONSTRAINT "tenant_appointments_review_note_length_check" CHECK ("review_note" IS NULL OR char_length("review_note") <= 2000)
);

CREATE UNIQUE INDEX "rental_applications_tenant_id_property_id_key" ON "rental_applications"("tenant_id", "property_id");
CREATE INDEX "rental_applications_status_created_at_idx" ON "rental_applications"("status", "created_at" DESC);
CREATE UNIQUE INDEX "leases_application_id_key" ON "leases"("application_id");
CREATE INDEX "leases_tenant_id_status_idx" ON "leases"("tenant_id", "status");
CREATE INDEX "leases_property_id_status_idx" ON "leases"("property_id", "status");
CREATE INDEX "lease_renewal_requests_status_created_at_idx" ON "lease_renewal_requests"("status", "created_at" DESC);
CREATE UNIQUE INDEX "rent_payment_requests_lease_id_period_key_key" ON "rent_payment_requests"("lease_id", "period_key");
CREATE INDEX "rent_payment_requests_tenant_id_status_due_date_idx" ON "rent_payment_requests"("tenant_id", "status", "due_date");
CREATE INDEX "rent_payment_requests_status_created_at_idx" ON "rent_payment_requests"("status", "created_at" DESC);
CREATE INDEX "maintenance_requests_tenant_id_status_created_at_idx" ON "maintenance_requests"("tenant_id", "status", "created_at" DESC);
CREATE INDEX "maintenance_requests_status_created_at_idx" ON "maintenance_requests"("status", "created_at" DESC);
CREATE INDEX "tenant_appointments_tenant_id_status_scheduled_at_idx" ON "tenant_appointments"("tenant_id", "status", "scheduled_at");
CREATE INDEX "tenant_appointments_status_scheduled_at_idx" ON "tenant_appointments"("status", "scheduled_at");

ALTER TABLE "rental_applications" ADD CONSTRAINT "rental_applications_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "rental_applications" ADD CONSTRAINT "rental_applications_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "properties"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "rental_applications" ADD CONSTRAINT "rental_applications_reviewer_id_fkey" FOREIGN KEY ("reviewer_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "leases" ADD CONSTRAINT "leases_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "leases" ADD CONSTRAINT "leases_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "properties"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "leases" ADD CONSTRAINT "leases_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "rental_applications"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "leases" ADD CONSTRAINT "leases_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "lease_renewal_requests" ADD CONSTRAINT "lease_renewal_requests_lease_id_fkey" FOREIGN KEY ("lease_id") REFERENCES "leases"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "lease_renewal_requests" ADD CONSTRAINT "lease_renewal_requests_reviewer_id_fkey" FOREIGN KEY ("reviewer_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "rent_payment_requests" ADD CONSTRAINT "rent_payment_requests_lease_id_fkey" FOREIGN KEY ("lease_id") REFERENCES "leases"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "rent_payment_requests" ADD CONSTRAINT "rent_payment_requests_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "rent_payment_requests" ADD CONSTRAINT "rent_payment_requests_reviewer_id_fkey" FOREIGN KEY ("reviewer_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "maintenance_requests" ADD CONSTRAINT "maintenance_requests_lease_id_fkey" FOREIGN KEY ("lease_id") REFERENCES "leases"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "maintenance_requests" ADD CONSTRAINT "maintenance_requests_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "maintenance_requests" ADD CONSTRAINT "maintenance_requests_reviewer_id_fkey" FOREIGN KEY ("reviewer_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "tenant_appointments" ADD CONSTRAINT "tenant_appointments_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "tenant_appointments" ADD CONSTRAINT "tenant_appointments_property_id_fkey" FOREIGN KEY ("property_id") REFERENCES "properties"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "tenant_appointments" ADD CONSTRAINT "tenant_appointments_lease_id_fkey" FOREIGN KEY ("lease_id") REFERENCES "leases"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "tenant_appointments" ADD CONSTRAINT "tenant_appointments_reviewer_id_fkey" FOREIGN KEY ("reviewer_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
