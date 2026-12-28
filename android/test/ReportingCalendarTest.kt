package org.familyfinance.app

import java.time.LocalDate
import java.time.YearMonth

fun main() {
    val january = ReportingCalendar.days(YearMonth.of(2027, 1))
    check(january.take(4).all { it == null })
    check(january[4] == LocalDate.of(2027, 1, 1))
    check(january.filterNotNull().last() == LocalDate.of(2027, 1, 31))
    val leap = ReportingCalendar.days(YearMonth.of(2028, 2))
    check(leap.filterNotNull().size == 29)
    for (year in listOf(1000, 1900, 2000, 2026, 2027, 9999)) {
        for (month in 1..12) {
            val period = YearMonth.of(year, month)
            val days = ReportingCalendar.days(period)
            check(days.size == 42)
            check(days.filterNotNull() == (1..period.lengthOfMonth()).map(period::atDay))
            check(days.indexOf(period.atDay(1)) == period.atDay(1).dayOfWeek.value - 1)
        }
        val page = ReportingCalendar.yearPage(year)
        check(page in 1000..9999 && year in page..page + 11)
    }
    println("Reporting calendar: Monday-first alignment, leap dates, valid month/year bounds passed")
}
