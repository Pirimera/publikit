---
"@publikit/ui": patch
"@publikit/views": patch
---

Fix blank rows and keyboard scrolling in DataTable as the viewport, row density or group layout changes. Keep focus on the same record and column after sorting or reordering. Align column widths and order across TableView groups.

Check that a table lower on the page fills its viewport and that the last row stays reachable after collapsing a group. Tab into the grid, sort a header with Enter, and move between pinned columns with the arrow keys.
