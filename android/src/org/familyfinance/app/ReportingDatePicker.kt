package org.familyfinance.app

import android.R
import android.app.Dialog
import android.os.Build
import android.view.Gravity
import android.view.View
import android.view.Window
import android.view.WindowManager
import android.view.accessibility.AccessibilityNodeInfo
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ScrollView
import java.time.LocalDate
import java.time.Month
import java.time.YearMonth
import java.time.format.DateTimeFormatter
import java.time.format.TextStyle
import java.util.Locale

internal class ReportingDatePicker(
    private val a: MainActivity,
    initialDate: LocalDate,
    private val onPick: (LocalDate) -> Unit
) {
    private enum class Mode { DAYS, MONTHS, YEARS }
    private data class Navigation(val label: String, val description: String, val canBack: Boolean, val canNext: Boolean)

    private val dialog = Dialog(a)
    private val today = LocalDate.now()
    private var selected = initialDate
    private var month = YearMonth.from(initialDate)
    private var firstYear = ReportingCalendar.yearPage(month.year)
    private var mode = Mode.DAYS
    private val summary = a.text("", 14, a.muted, false)
    private val grid = a.column()
    private val heading = a.text("", 17, a.ink, true)
    private val caret = a.glyph("chevron", a.muted)
    private val previous = arrow("Previous month", true) { step(-1) }
    private val next = arrow("Next month", false) { step(1) }
    private val dayLabel = DateTimeFormatter.ofPattern("EEEE, d MMMM yyyy", Locale.ENGLISH)
    private val monthLabel = DateTimeFormatter.ofPattern("MMMM yyyy", Locale.ENGLISH)

    fun open() {
        dialog.requestWindowFeature(Window.FEATURE_NO_TITLE)
        val window = dialog.window!!
        window.setBackgroundDrawableResource(R.color.transparent)
        window.setGravity(Gravity.BOTTOM)
        window.addFlags(WindowManager.LayoutParams.FLAG_DIM_BEHIND)
        window.setDimAmount(.4f)

        val shell = a.column()
        shell.background = a.rounded(a.bg, 26)
        shell.setPadding(a.dp(16f), a.dp(14f), a.dp(16f), a.dp(12f))
        val title = a.text("Reporting date", 22, a.ink, true)
        if (Build.VERSION.SDK_INT >= 28) title.isAccessibilityHeading = true
        title.setPadding(a.dp(8f), a.dp(6f), a.dp(8f), a.dp(4f))
        shell.addView(title)
        summary.setPadding(a.dp(8f), 0, a.dp(8f), a.dp(12f))
        summary.accessibilityLiveRegion = View.ACCESSIBILITY_LIVE_REGION_POLITE
        shell.addView(summary)

        val calendar = a.column()
        calendar.background = a.rounded(a.surface, 24)
        calendar.setPadding(a.dp(6f), a.dp(4f), a.dp(6f), a.dp(6f))
        val nav = a.row()
        nav.addView(previous)
        val center = a.row()
        center.gravity = Gravity.CENTER
        heading.importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
        center.addView(heading)
        caret.rotation = 90f
        val caretParams = LinearLayout.LayoutParams(a.dp(16f), a.dp(16f))
        caretParams.marginStart = a.dp(5f)
        center.addView(caret, caretParams)
        center.background = a.touch(0, 18)
        clickable(center) {
            mode = when (mode) {
                Mode.DAYS -> Mode.MONTHS
                Mode.MONTHS -> { firstYear = ReportingCalendar.yearPage(month.year); Mode.YEARS }
                Mode.YEARS -> Mode.DAYS
            }
            render()
        }
        nav.addView(center, LinearLayout.LayoutParams(0, a.dp(48f), 1f))
        nav.addView(next)
        calendar.addView(nav)
        centerControl = center
        calendar.addView(grid)
        shell.addView(calendar, LinearLayout.LayoutParams(-1, -2))

        val actions = a.row()
        actions.addView(a.action("Today", Runnable {
            selected = today
            month = YearMonth.from(today)
            mode = Mode.DAYS
            render()
        }))
        actions.addView(View(a), LinearLayout.LayoutParams(0, 1, 1f))
        actions.addView(a.action("Cancel", Runnable { dialog.dismiss() }))
        shell.addView(actions)
        val apply = a.action("Apply date", Runnable {
            dialog.dismiss()
            onPick(selected)
        })
        apply.setTextSize(16f)
        apply.setTextColor(a.bg)
        apply.background = a.touch(a.ink, 28)
        shell.addView(apply, LinearLayout.LayoutParams(-1, a.dp(52f)))

        val scroll = ScrollView(a)
        scroll.isFillViewport = false
        scroll.addView(shell)
        dialog.setContentView(scroll)
        render()
        dialog.show()
        window.setLayout(minOf(a.resources.displayMetrics.widthPixels, a.dp(480f)), -2)
    }

    private lateinit var centerControl: View

    private fun step(delta: Int) {
        when (mode) {
            Mode.DAYS -> month = month.plusMonths(delta.toLong()).coerceIn(ReportingCalendar.firstMonth, ReportingCalendar.lastMonth)
            Mode.MONTHS -> month = month.plusYears(delta.toLong()).coerceIn(ReportingCalendar.firstMonth, ReportingCalendar.lastMonth)
            Mode.YEARS -> firstYear = (firstYear + delta * 12).coerceIn(1000, ReportingCalendar.yearPage(9999))
        }
        render()
    }

    private fun render() {
        summary.text = selected.format(dayLabel)
        val (label, description, canBack, canNext) = when (mode) {
            Mode.DAYS -> Navigation(month.format(monthLabel), "Choose month and year", month > ReportingCalendar.firstMonth, month < ReportingCalendar.lastMonth)
            Mode.MONTHS -> Navigation(month.year.toString(), "Choose year", month.year > 1000, month.year < 9999)
            Mode.YEARS -> Navigation("${firstYear}–${minOf(firstYear + 11, 9999)}", "Back to calendar", firstYear > 1000, firstYear < ReportingCalendar.yearPage(9999))
        }
        heading.text = label
        centerControl.contentDescription = "$label, $description"
        val unit = when (mode) { Mode.DAYS -> "month"; Mode.MONTHS -> "year"; Mode.YEARS -> "12 years" }
        updateArrow(previous, "Previous $unit", canBack)
        updateArrow(next, "Next $unit", canNext)
        grid.removeAllViews()
        when (mode) {
            Mode.DAYS -> renderDays()
            Mode.MONTHS -> renderMonths()
            Mode.YEARS -> renderYears()
        }
    }

    private fun renderDays() {
        val labels = a.row()
        for (day in listOf("M", "T", "W", "T", "F", "S", "S")) {
            val label = a.text(day, 12, a.muted, true)
            label.gravity = Gravity.CENTER
            label.importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
            labels.addView(label, LinearLayout.LayoutParams(0, a.dp(28f), 1f))
        }
        grid.addView(labels)
        for (week in ReportingCalendar.days(month).chunked(7)) {
            val row = a.row()
            for (day in week) {
                if (day == null) row.addView(View(a), LinearLayout.LayoutParams(0, a.dp(44f), 1f))
                else {
                    val isChosen = day == selected
                    val isToday = day == today
                    val label = day.format(dayLabel) + if (isToday) ", today" else ""
                    row.addView(cell(day.dayOfMonth.toString(), label, isChosen, isToday, 44) {
                        selected = day
                        render()
                    }, LinearLayout.LayoutParams(0, a.dp(44f), 1f))
                }
            }
            grid.addView(row)
        }
    }

    private fun renderMonths() {
        for (group in Month.values().toList().chunked(3)) {
            val row = a.row()
            for (item in group) {
                val label = item.getDisplayName(TextStyle.FULL, Locale.ENGLISH)
                row.addView(cell(item.getDisplayName(TextStyle.SHORT, Locale.ENGLISH), "$label ${month.year}", month.month == item, false, 72) {
                    month = YearMonth.of(month.year, item)
                    mode = Mode.DAYS
                    render()
                }, LinearLayout.LayoutParams(0, a.dp(72f), 1f))
            }
            grid.addView(row)
        }
    }

    private fun renderYears() {
        for (group in (firstYear..firstYear + 11).chunked(3)) {
            val row = a.row()
            for (year in group) {
                if (year > 9999) row.addView(View(a), LinearLayout.LayoutParams(0, a.dp(72f), 1f))
                else row.addView(cell(year.toString(), year.toString(), month.year == year, false, 72) {
                    month = YearMonth.of(year, month.month)
                    mode = Mode.MONTHS
                    render()
                }, LinearLayout.LayoutParams(0, a.dp(72f), 1f))
            }
            grid.addView(row)
        }
    }

    private fun cell(text: String, description: String, chosen: Boolean, current: Boolean, height: Int, click: () -> Unit): View {
        val hit = FrameLayout(a)
        val label = a.text(text, 16, if (chosen) a.bg else a.ink, chosen || current)
        label.gravity = Gravity.CENTER
        label.importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
        val mark = a.rounded(if (chosen) a.ink else 0, 16)
        if (current && !chosen) mark.setStroke(a.dp(1f), a.accent)
        label.background = mark
        val params = FrameLayout.LayoutParams(-1, a.dp((height - 6).toFloat()), Gravity.CENTER)
        params.marginStart = a.dp(2f)
        params.marginEnd = a.dp(2f)
        hit.addView(label, params)
        hit.background = a.touch(0, 16)
        hit.contentDescription = description
        hit.isSelected = chosen
        clickable(hit, click)
        return hit
    }

    private fun arrow(description: String, back: Boolean, click: () -> Unit): View {
        val hit = FrameLayout(a)
        val icon = a.glyph("chevron", a.ink)
        if (back) icon.rotation = 180f
        hit.addView(icon, FrameLayout.LayoutParams(a.dp(20f), a.dp(20f), Gravity.CENTER))
        hit.layoutParams = LinearLayout.LayoutParams(a.dp(48f), a.dp(48f))
        hit.background = a.touch(0, 24)
        hit.contentDescription = description
        clickable(hit, click)
        return hit
    }

    private fun updateArrow(view: View, description: String, enabled: Boolean) {
        view.contentDescription = description
        view.isEnabled = enabled
        view.isFocusable = enabled
        view.alpha = if (enabled) 1f else .42f
    }

    private fun clickable(view: View, click: () -> Unit) {
        view.isFocusable = true
        view.setOnClickListener { click() }
        view.accessibilityDelegate = object : View.AccessibilityDelegate() {
            override fun onInitializeAccessibilityNodeInfo(host: View, info: AccessibilityNodeInfo) {
                super.onInitializeAccessibilityNodeInfo(host, info)
                info.className = Button::class.java.name
            }
        }
    }
}
