export type PaymentDateChange = { readonly id: string; readonly date: string | null };

export function isPaymentDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^[1-9]\d{3}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(value)) return false;
  const date = new Date(value + "T00:00:00Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function parsePaymentDateChange(body: unknown): PaymentDateChange | null {
  if (typeof body !== "object" || body === null || !("id" in body) || !("date" in body)) return null;
  const { id, date } = body;
  return typeof id === "string" && /^[^\p{Cc}]{1,200}$/u.test(id) && (date === null || isPaymentDate(date)) ? { id, date } : null;
}

// The existing audited edit journal stores scoped values, not bank records. Its revision triggers already invalidate caches.
export const paymentDateEdit = ({ id, date }: PaymentDateChange) => ({ target: `date:${id}`, category: date });
