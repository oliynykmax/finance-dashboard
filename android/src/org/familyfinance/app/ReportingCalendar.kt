package org.familyfinance.app

import java.time.LocalDate
import java.time.YearMonth

internal object ReportingCalendar {
    val firstMonth = YearMonth.of(1000, 1)
    val lastMonth = YearMonth.of(9999, 12)

    fun days(month: YearMonth): List<LocalDate?> {
        val offset = month.atDay(1).dayOfWeek.value - 1
        return List(42) { index ->
            val day = index - offset + 1
            if (day in 1..month.lengthOfMonth()) month.atDay(day) else null
        }
    }

    fun yearPage(year: Int): Int = 1000 + ((year - 1000) / 12) * 12
}
