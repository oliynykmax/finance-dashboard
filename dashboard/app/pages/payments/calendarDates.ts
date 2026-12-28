import { isPaymentDate } from "../../../core/payment-date.ts";

const iso = (date: Date) => date.toISOString().slice(0, 10);
export const dayOf = (date: string) => new Date(date + "T00:00:00Z");
export const moveDay = (date: string, delta: number) => {
  const d = dayOf(date);
  d.setUTCDate(d.getUTCDate() + delta);
  const next = iso(d);
  return isPaymentDate(next) ? next : date;
};
const daysInMonth = (first: Date) => new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
export function calendarDays(month: string) {
  const first = dayOf(month + "-01");
  const offset = (first.getUTCDay() + 6) % 7;
  const days = daysInMonth(first);
  return Array.from({ length: 42 }, (_, i) => {
    const day = i - offset + 1;
    return day > 0 && day <= days ? month + "-" + String(day).padStart(2, "0") : null;
  });
}
export const allowedMonth = (month: string) => month >= "1000-01" && month <= "9999-12";
export const toMonth = (date: string, month: string) =>
  month + "-" + String(Math.min(Number(date.slice(8)), daysInMonth(dayOf(month + "-01")))).padStart(2, "0");

