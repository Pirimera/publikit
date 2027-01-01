---
"@publikit/ui": minor
---

Jump straight to a month and a year: `showMonthYearSelect` on `Calendar`, `CalendarMonths` and `DatePicker` puts two selects above the days. The years run from `min` to `max`, which suits birthdays. The month and year range pickers use the same `Select` in place of the browser's.

`DatePicker` also takes `name` (with `startName` and `endName` for a range), `form`, `required`, `readOnly`, `clearable` and `unavailable`. It submits ISO dates, and an empty `required` picker shows the `FieldError` of its `Field`. Previous and Next skip unavailable days. Each prop is off by default. Translate the clear button with `UiLabels.datePicker.clear`.

Four more props do more with the day calendar:

- `showWeekNumbers`, also on `Calendar` and `CalendarMonths`, numbers the weeks.
- `presets` lists ready-made dates or ranges beside the calendar.
- `allowInput` lets people type the date, or both ends of a range.
- `showTime` adds a time, and submits `2026-10-27T14:30`.

The new texts are `UiLabels.weekNumber` and `start`, `end`, `time` and `presets` of `UiLabels.datePicker`.

```tsx
<DatePicker value={birthday} onChange={setBirthday} showMonthYearSelect min={new Date(1920, 0, 1)} max={new Date()} />
```