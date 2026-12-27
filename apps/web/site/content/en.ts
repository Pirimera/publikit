export const en = {
  skip: 'Skip to content', home: 'Overview', docs: 'Docs',
  search: 'Search', query: 'Search docs and examples', empty: 'No results. Try “Calendar”.',
  language: 'Language', menu: 'Menu', close: 'Close', dark: 'Dark theme', light: 'Light theme',
  preview: 'Developer preview', title: ['React UI for', 'people and', 'AI agents.'],
  summary: 'Build accessible interfaces, give agents precise controls, and turn your data into generative UI.',
  start: 'Read the docs', you: 'You', agent: 'Agent',
  cards: [
    {
      name: 'React components',
      description: 'Compose accessible controls with React and Tailwind CSS. Inspect the props and copy a working example.',
    },
    {
      name: 'Agent actions',
      description: 'Choose what an agent can read and change. Check the result against the state of your app.',
    },
    {
      name: 'Generative UI',
      description: 'Render a validated layout with data from your app. Keep a useful fallback when a response is invalid.',
    },
  ],
  local: 'Local example', testAgent: 'Ask agent to select a week', pending: 'Selecting…',
  agentDone: 'Week selected and verified', failed: 'Action failed. Select dates manually.', reset: 'Reset',
  calendar: 'Calendar', description: 'Pick a date, multiple dates, or a continuous range. Values use ISO dates.',
  single: 'Single date', multiple: 'Multiple dates', range: 'Date range', mode: 'Selection mode',
  previousMonth: 'Previous month', nextMonth: 'Next month', dates: 'Selected dates', none: 'No dates selected',
  live: 'Live example', usage: 'Usage', props: 'API reference', setup: 'Installation', onPage: 'On this page',
  setupNote: 'The new packages are not on npm yet. Try this example here, or run it in a workspace with React 19, Tailwind CSS v4 and the local @publikit/ui package. Import Tailwind once, then the UI styles and optional palette.',
  prop: 'Prop', type: 'Type', meaning: 'Behavior', propText: [
    'Select one date, a set of dates, or a range.', 'Read the current selection in controlled mode.',
    'Set the initial selection in uncontrolled mode.', 'Receive the selection after it changes.',
    'Choose the initial month as YYYY-MM.', 'Localize the month, weekdays and date labels.',
    'Set the first weekday, starting with Sunday at 0.',
  ],
  copy: 'Copy code', copied: 'Copied', copyLink: 'Copy link', linkCopied: 'Link copied',
  copyError: 'Clipboard unavailable. Select the text below to copy it.', show: 'Show code', hide: 'Hide code',
  wrong: 'This example could not be found. Showing the default date range.', recover: 'Use default',
  guides: 'Components', related: 'Guides', licenses: 'Licenses', mit: 'Code under MIT', built: 'By Pirimera',
  calendarTitle: 'Pick dates', syntax: 'React example',
};
export type Copy = typeof en;
