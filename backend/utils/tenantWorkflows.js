export class TenantWorkflowValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = "TenantWorkflowValidationError";
    this.status = 400;
  }
}

export function parseDateOnly(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value
    ? null
    : parsed;
}

export function parsePositiveAmount(value) {
  const amount = Number(value);
  return Number.isFinite(amount) && amount > 0 && amount <= 1_000_000_000_000
    ? amount
    : null;
}

export function parseText(value, { field, min = 0, max }) {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string") {
    throw new TenantWorkflowValidationError(`${field} must be text.`);
  }
  const text = value.trim();
  if (!text && min === 0) return null;
  if (text.length < min || text.length > max) {
    throw new TenantWorkflowValidationError(
      `${field} must be between ${min || 1} and ${max} characters.`,
    );
  }
  return text;
}

export function getCurrentRentPeriod(now = new Date()) {
  return now.toISOString().slice(0, 7);
}

export const APPOINTMENT_SLOT_MINUTES = 60;

export function getAppointmentConflictWindow(
  scheduledAt,
  slotMinutes = APPOINTMENT_SLOT_MINUTES,
) {
  const date = scheduledAt instanceof Date ? scheduledAt : new Date(scheduledAt);
  if (!Number.isFinite(date.getTime()) || !Number.isFinite(slotMinutes) || slotMinutes <= 0) {
    return null;
  }
  const halfWindowMs = slotMinutes * 60 * 1000;
  return {
    start: new Date(date.getTime() - halfWindowMs),
    end: new Date(date.getTime() + halfWindowMs),
  };
}

export function rentDueDate(periodKey, dueDay) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(periodKey) ||
      !Number.isInteger(dueDay) ||
      dueDay < 1 ||
      dueDay > 28) {
    throw new TenantWorkflowValidationError("Rent period or due day is invalid.");
  }
  return new Date(`${periodKey}-${String(dueDay).padStart(2, "0")}T00:00:00.000Z`);
}
