export const VAT_RATE_PERCENT = 15;
const MAX_PAYMENT_CENTS = 999_999_999_999_999;

export function calculatePaymentAmounts(price) {
  const subtotalCents = Math.round(Number(price) * 100);
  if (!Number.isSafeInteger(subtotalCents) || subtotalCents <= 0) {
    return null;
  }

  const vatCents = Math.round((subtotalCents * VAT_RATE_PERCENT) / 100);
  const totalCents = subtotalCents + vatCents;
  if (!Number.isSafeInteger(totalCents) || totalCents > MAX_PAYMENT_CENTS) {
    return null;
  }

  return {
    subtotal: subtotalCents / 100,
    vatAmount: vatCents / 100,
    amount: totalCents / 100,
  };
}
