/** TipTap JSON for the stories. */

type Json = Record<string, unknown>;

function text(value: string, ...marks: string[]): Json {
  return marks.length > 0 ? { type: 'text', text: value, marks: marks.map((type) => ({ type })) } : { type: 'text', text: value };
}

function paragraph(...content: Json[]): Json {
  return content.length > 0 ? { type: 'paragraph', content } : { type: 'paragraph' };
}

function heading(level: 1 | 2 | 3, value: string): Json {
  return { type: 'heading', attrs: { level }, content: [text(value)] };
}

function listItem(value: string): Json {
  return { type: 'listItem', content: [paragraph(text(value))] };
}

function task(value: string, checked: boolean): Json {
  return { type: 'taskItem', attrs: { checked }, content: [paragraph(text(value))] };
}

export const HANDBOOK_DOC: Json = {
  type: 'doc',
  content: [
    heading(2, 'How we plan the week'),
    paragraph(
      text('Every Monday the desk agrees on '),
      text('three priorities', 'bold'),
      text(' for the week. Anything else is '),
      text('nice to have', 'italic'),
      text(' and may slip. Decisions are written down '),
      text('here', 'underline'),
      text(', not in chat, and the '),
      text('owner of each item is named', 'highlight'),
      text('.'),
    ),
    { type: 'callout', attrs: { type: 'info' }, content: [paragraph(text('The planning meeting is at 09:30 in room 2. Remote colleagues join from the calendar invite.'))] },
    heading(3, 'Before the meeting'),
    { type: 'bulletList', content: [listItem('Update the status of your open tasks'), listItem('Add new proposals to the board'), listItem('Flag anything that is blocked')] },
    heading(3, 'This week'),
    {
      type: 'taskList',
      content: [task('Publish the readership report', true), task('Review the budget sheet with finance', false), task('Onboard two new correspondents', false)],
    },
    { type: 'blockquote', content: [paragraph(text('If it is not written down, it was not decided.'))] },
    {
      type: 'details',
      content: [
        { type: 'detailsSummary', content: [text('Who to ask')] },
        { type: 'detailsContent', content: [paragraph(text('Planning: Dana Whitfield. Budget: Omar Haddad. Tools and access: the office admins.'))] },
      ],
    },
    { type: 'orderedList', attrs: { start: 1 }, content: [listItem('Agree on priorities'), listItem('Assign owners'), listItem('Set the review date')] },
    { type: 'codeBlock', content: [text('status: on-track | at-risk | blocked')] },
    { type: 'horizontalRule' },
    { type: 'image', attrs: { attachmentId: 'chart', alt: 'Weekly readership chart', src: null } },
    paragraph(text('See also the '), { type: 'text', text: 'team handbook', marks: [{ type: 'link', attrs: { href: 'https://example.com/handbook' } }] }, text('.')),
  ],
};

export const SHORT_DOC: Json = {
  type: 'doc',
  content: [paragraph(text('Notes from the stand-up: the report ships on Thursday, the budget review moves to next week.'))],
};

export const EMPTY_DOC: Json = { type: 'doc', content: [{ type: 'paragraph' }] };

/** The same short document after an edit that was never saved, for the recovery banner. */
export const UNSAVED_DOC: Json = {
  type: 'doc',
  content: [
    paragraph(text('Notes from the stand-up: the report ships on Thursday, the budget review moves to next week.')),
    paragraph(text('Added after the meeting: Omar confirms the new date.')),
  ],
};

export const LEGACY_HTML =
  '<h2>Imported page</h2><p>This body is an <strong>HTML string</strong>, as older content is stored. The preview parses it with the same schema.</p><ul><li>First point</li><li>Second point</li></ul>';
