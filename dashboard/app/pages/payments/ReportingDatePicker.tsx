import { createSignal, flush, For, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { helsinkiToday } from "#domain/format.ts";
import { shiftMonth } from "#domain/Planning.ts";
import { allowedMonth, calendarDays, dayOf, moveDay, toMonth } from "./calendarDates.ts";
import { Icon } from "./Icons.tsx";
import { longDay } from "./payments.ts";

const months = Array.from({ length: 12 }, (_, i) =>
  new Intl.DateTimeFormat("en", { month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2020, i, 1))));
const positions = Array.from({ length: 42 }, (_, i) => i);
const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function ReportingDatePicker(props: {
  readonly value: string;
  readonly disabled: boolean;
  readonly choose: (value: string) => void;
  readonly children: JSX.Element;
}) {
  const today = helsinkiToday();
  const [open, setOpen] = createSignal(false);
  const [active, setActive] = createSignal(props.value);
  const month = () => active().slice(0, 7);
  let trigger: HTMLButtonElement | undefined;
  let calendar: HTMLDivElement | undefined;
  const focusDay = () => { flush(); calendar?.querySelector<HTMLButtonElement>('[tabindex="0"][data-date]')?.focus(); };
  const close = () => { setOpen(false); flush(); trigger?.focus(); };
  const show = () => {
    if (open()) return close();
    setActive(props.value);
    setOpen(true);
    focusDay();
  };
  const jumpMonth = (next: string) => { if (allowedMonth(next)) setActive(toMonth(active(), next)); };
  const choose = (date: string) => { props.choose(date); close(); };
  const keyboard = (event: KeyboardEvent, date: string) => {
    const weekday = (dayOf(date).getUTCDay() + 6) % 7;
    const offsets: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7, Home: -weekday, End: 6 - weekday };
    const delta = offsets[event.key];
    if (delta !== undefined) setActive(moveDay(date, delta));
    else if (event.key === "PageUp" || event.key === "PageDown") jumpMonth(shiftMonth(month(), (event.key === "PageUp" ? -1 : 1) * (event.shiftKey ? 12 : 1)));
    else return;
    event.preventDefault();
    focusDay();
  };
  return <>
    <button ref={(el) => { trigger = el; }} id="ed-payment-date" class="report-date-trigger" type="button" aria-label="Reporting date" aria-describedby="report-date-value" aria-expanded={open() ? "true" : "false"} aria-controls="report-date-calendar" data-date={props.value} disabled={props.disabled} onClick={show}>
      <span id="report-date-value">{longDay(props.value, true)}</span><Icon name="chevron" />
    </button>
    {props.children}
    <Show when={open()}>
      <div id="report-date-calendar" class="report-calendar" ref={(el) => { calendar = el; }} role="group" aria-label="Choose reporting date"
        onKeyDown={(event) => {
          if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); close(); }
        }}>
        <div class="report-calendar-nav">
          <button type="button" class="roundbtn prev-month" aria-label="Previous month" disabled={!allowedMonth(shiftMonth(month(), -1))} onClick={() => jumpMonth(shiftMonth(month(), -1))}><Icon name="chevron" /></button>
          <select aria-label="Month" value={month().slice(5)} onChange={(event) => jumpMonth(month().slice(0, 4) + "-" + event.currentTarget.value)}>
            {months.map((name, i) => <option value={String(i + 1).padStart(2, "0")}>{name}</option>)}
          </select>
          <input aria-label="Year" type="number" min="1000" max="9999" step="1" value={month().slice(0, 4)}
            onChange={(event) => { const year = event.currentTarget.value; if (/^[1-9]\d{3}$/.test(year)) jumpMonth(year + month().slice(4)); else event.currentTarget.value = month().slice(0, 4); }}
            onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); event.currentTarget.blur(); } }} />
          <button type="button" class="roundbtn" aria-label="Next month" disabled={!allowedMonth(shiftMonth(month(), 1))} onClick={() => jumpMonth(shiftMonth(month(), 1))}><Icon name="chevron" /></button>
        </div>
        <div class="report-calendar-grid" aria-label={months[Number(month().slice(5)) - 1] + " " + month().slice(0, 4)}>
          {weekdays.map((name) => <span class="report-weekday">{name}</span>)}
          <For each={positions}>{(i) => <Show when={calendarDays(month())[i]} fallback={<span aria-hidden="true" />} keyed>{(date) =>
            <button type="button" class="report-day" data-date={date} tabindex={date === active() ? 0 : -1}
              aria-label={longDay(date, true)} aria-pressed={props.value === date ? "true" : "false"} aria-current={today === date ? "date" : undefined}
              onFocus={() => setActive(date)} onKeyDown={(event) => keyboard(event, date)} onClick={() => choose(date)}>{Number(date.slice(8))}</button>
          }</Show>}</For>
        </div>
        <div class="report-calendar-footer">
          <button type="button" class="textbtn" onClick={() => choose(today)}>Today</button>
          <button type="button" class="textbtn" onClick={close}>Cancel</button>
        </div>
      </div>
    </Show>
  </>;
}
