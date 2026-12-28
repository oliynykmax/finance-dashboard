import { analyticsTransactions } from "./Analytics.ts";
import type { Transaction } from "./contracts.ts";
import { counts, type Member } from "./Member.ts";

export interface CategorySpend {
  readonly category: string;
  readonly amount: number;
}

/** Explicit future allocation of a real recorded payment, including its nonzero pending authorization. */
export function isPrepaidAllocation(t: Transaction, today: string): boolean {
  return !!t.dateBeforeOverride && !!t.paid && t.paid <= today && t.date > today;
}

export function prepaidAllocationCents(txns: readonly Transaction[], month: string, today: string): number {
  return analyticsTransactions(txns)
    .filter((t) => t.flow === "expense" && t.date.startsWith(month) && isPrepaidAllocation(t, today))
    .reduce((sum, t) => sum - Math.round(t.amount * 100), 0);
}

/** Analytics stops at today; Planning also budgets explicitly allocated future dates already recorded at the bank. */
export function monthSpending(
  txns: ReadonlyArray<Transaction>,
  member: Member,
  month: string,
  today: string,
  includePrepaid = false,
): Array<CategorySpend> {
  const totals = new Map<string, number>();
  for (const t of analyticsTransactions(txns)) {
    if (
      t.flow !== "expense" ||
      !counts(member, t.owner) ||
      !t.date.startsWith(month) ||
      (t.dateBeforeOverride && t.paid > today) ||
      (t.date > today && !(includePrepaid && isPrepaidAllocation(t, today)))
    )
      continue;
    totals.set(t.category, (totals.get(t.category) ?? 0) + Math.round(t.amount * 100));
  }
  return [...totals]
    .map(([category, cents]) => ({ category, amount: -cents / 100 }))
    .filter((row) => Math.abs(row.amount) >= 0.005)
    .sort((a, b) => b.amount - a.amount);
}
