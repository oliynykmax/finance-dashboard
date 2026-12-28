import { expect, test } from "bun:test";
import { isPaymentDate, parsePaymentDateChange, paymentDateEdit } from "./payment-date.ts";

test("calendar dates and nullable reset validate without a timezone conversion", () => {
  for (const date of ["2027-01-10", "2028-02-29", "1900-02-28"]) expect(isPaymentDate(date)).toBe(true);
  for (const date of ["2027-02-29", "2026-04-31", "1900-02-29", "0001-01-01", "2027-01-01T00:00:00Z", "2027-1-2", "", 20270110])
    expect(isPaymentDate(date)).toBe(false);
  const change = parsePaymentDateChange({ id: "api:ticket", date: "2027-01-10" });
  expect(change).toEqual({ id: "api:ticket", date: "2027-01-10" });
  expect(paymentDateEdit(change!)).toEqual({ target: "date:api:ticket", category: "2027-01-10" });
  expect(paymentDateEdit(parsePaymentDateChange({ id: "api:ticket", date: null })!)).toEqual({ target: "date:api:ticket", category: null });
  expect(parsePaymentDateChange({ id: "bad\nkey", date: null })).toBeNull();
  expect(parsePaymentDateChange({ id: "api:ticket" })).toBeNull();
});
