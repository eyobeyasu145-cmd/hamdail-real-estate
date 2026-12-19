ALTER TYPE "payment_status" ADD VALUE 'awaiting_approval';
ALTER TYPE "payment_status" ADD VALUE 'approved';
ALTER TYPE "payment_status" ADD VALUE 'rejected';

CREATE TYPE "payment_method" AS ENUM ('chapa', 'demo_manual');
CREATE TYPE "payment_intent" AS ENUM ('sale', 'rent');

ALTER TABLE "properties"
ADD COLUMN "listing_intent" "payment_intent" NOT NULL DEFAULT 'sale';

UPDATE "properties"
SET "listing_intent" = 'rent'
WHERE "status" = 'rent' OR "monthly_rent" IS NOT NULL;

ALTER TABLE "payments"
ADD COLUMN "payment_method" "payment_method" NOT NULL DEFAULT 'chapa',
ADD COLUMN "intent" "payment_intent" NOT NULL DEFAULT 'sale',
ADD COLUMN "previous_property_status" "property_status";
