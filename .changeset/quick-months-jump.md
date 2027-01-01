---
"@publikit/ui": minor
---

Jump straight to a month and a year: `showMonthYearSelect` on `Calendar`, `CalendarMonths` and `DatePicker` puts two selects above the days. The years run from `min` to `max`, which suits birthdays. The month and year range pickers use the same `Select` in place of the browser's.

`DatePicker` also takes `name` (with `startName` and `endName` for a range), `form`, `required`, `readOnly`, `clearable` and `unavailable`. It submits ISO dates, and an empty `required` picker shows the `FieldError` of its `Field`. Previous and Next skip unavailable days. Each prop is off by default. Translate the clear button with `UiLabels.datePicker.clear`.

Five more props do more with the day calendar:

- `showWeekNumbers`, also on `Calendar` and `CalendarMonths`, numbers the weeks.
- `presets` lists ready-made dates or ranges beside the calendar.
- `allowInput` lets people type the date, or both ends of a range.
- `showTime` adds a time, and submits `2026-10-27T14:30`.
- `mode="multiple"` picks any number of days. Its `value` is a `Date[]`.

An empty `FieldError` now words the problems of a typed date or time from `UiLabels.fieldError`, which `DateInput` and `TimeInput` showed in English only.

The new texts are `UiLabels.weekNumber`, `UiLabels.fieldError` and `start`, `end`, `time`, `presets` and `selectedCount` of `UiLabels.datePicker`.

```tsx
<DatePicker value={birthday} onChange={setBirthday} showMonthYearSelect min={new Date(1920, 0, 1)} max={new Date()} />
```