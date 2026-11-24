-- Preserve existing charges as subtotal-only while applying VAT to new payments.
ALTER TABLE "payments"
ADD COLUMN "subtotal" DECIMAL(15,2),
ADD COLUMN "vat_amount" DECIMAL(15,2);

UPDATE "payments"
SET "subtotal" = "amount",
    "vat_amount" = 0;

ALTER TABLE "payments"
ALTER COLUMN "subtotal" SET NOT NULL,
ALTER COLUMN "vat_amount" SET NOT NULL,
ADD CONSTRAINT "payments_subtotal_check" CHECK ("subtotal" > 0),
ADD CONSTRAINT "payments_vat_amount_check" CHECK ("vat_amount" >= 0),
ADD CONSTRAINT "payments_total_check" CHECK ("amount" = "subtotal" + "vat_amount");
