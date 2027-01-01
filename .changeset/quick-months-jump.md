---
"@publikit/ui": minor
---

Jump straight to a month and a year: `showMonthYearSelect` on `Calendar`, `CalendarMonths` and `DatePicker` puts two selects above the days. The years run from `min` to `max`, which suits birthdays. The month and year range pickers use the same `Select` in place of the browser's.

`DatePicker` also takes `name` (with `startName` and `endName` for a range), `form`, `required`, `readOnly`, `clearable` and `unavailable`. It submits ISO dates, and an empty `required` picker shows the `FieldError` of its `Field`. Previous and Next skip unavailable days. Each prop is off by default. Translate the clear button with `UiLabels.datePicker.clear`.

`showWeekNumbers` on the same three numbers the weeks. Name them with `UiLabels.weekNumber`.

```tsx
<DatePicker value={birthday} onChange={setBirthday} showMonthYearSelect min={new Date(1920, 0, 1)} max={new Date()} />
```