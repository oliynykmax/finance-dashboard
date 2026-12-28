import { expect, test } from "bun:test";
import { calendarDays } from "./calendarDates.ts";

test("calendar aligns dates to a Monday-first grid and includes leap day", () => {
  const feb = calendarDays("2028-02");
  expect(feb).toHaveLength(42);
  expect(feb.slice(0, 3)).toEqual([null, "2028-02-01", "2028-02-02"]);
  expect(feb.filter(Boolean)).toHaveLength(29);
  expect(feb[29]).toBe("2028-02-29");
  expect(calendarDays("2027-02").filter(Boolean)).toHaveLength(28);
  expect(calendarDays("2027-01")[4]).toBe("2027-01-01");
});
