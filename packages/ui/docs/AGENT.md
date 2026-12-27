# The Publikit agent bridge

Import `createPublikitAgent` from `@publikit/ui/agent` in a lazy entry. Create it before mounting the controls. The SDK records controls as they mount. The normal UI entry does not install an agent.

## Integration

The application holds the host. Give a tool adapter only `host.client`. Keep the host, its client and the SDK out of global variables. An agent operates on one document and one session. Isolate demos in their own frame. Server permissions still govern data access and writes.

```ts
import { createPublikitAgent } from '@publikit/ui/agent';

const host = createPublikitAgent({
  root: () => document.getElementById('workbench'),
  locale: 'tr',
  timeoutMs: 3000,
});

// After rendering an Input inside #workbench, register the mounted field.
const remove = host.register({
  id: 'profile.name',
  label: labels.name,
  kind: 'textbox',
  sdk: 'input',
  element: () => document.getElementById('display-name'),
  read: () => mayRead() ? { value: getCommittedName() } : null,
  actions: {
    setValue: {
      enabled: () => mayEdit(),
      prepare: (_, args) => {
        const [value] = args;
        if (args.length !== 1 || typeof value !== 'string' || value.length > 80) return null;
        return { expected: { value } };
      },
    },
  },
});

const names = host.client.query({ kind: 'textbox' });
const result = await host.client.act({
  id: 'profile.name', action: 'setValue', args: ['Deniz'],
}, signal);

// On unmount, unregister. On sign-out or context change, dispose the entire host.
remove();
host.dispose();
```

Register in a layout effect that returns the unregister function. Keep callbacks current without replacing a registration on each render. Use committed application state, including the actual page of rows, for `read`. The [agent example](../../../apps/web/src/agent/Agent.tsx) shows this lifecycle with a controlled input, board and link.

## Permissions and output

- Each registration grants read access to an explicit projection. Return `null` on permission loss. Give each component a stable ID and its localized accessible label. If a label matches multiple components, acting by label is denied. SDK refs stay internal. The bridge resolves them with `elementOf` and requires one match inside the registered element.
- Register the narrowest possible element. Hidden and secret marks, password, one-time-code and payment fields exclude the surface. Protected descendants also exclude their container. Disabled, read-only and confirmation-marked controls grant no automatic action. Application data in `read` must already be authorized. Keep private identifiers, URLs, values and internal labels out of that projection.
- `snapshot()` lists the allowed surfaces. `query({id, kind, text})` searches only this projection, including item and destination names. It never opens closed controls. A list supplies `items`, `total`, `page` and `hasMore`. The host supplies only the current permitted page.
- Actions default to empty. SDK-backed actions must also be offered by the live component. Host-backed actions supply `run(signal)` and use the application's ordinary handlers. A navigation registration binds one semantic link and verifies its active destination. Accept no arbitrary URL.
- Validate the complete argument list in `prepare`. Return `null` for an illegal request. Predict the full public state with the same item order the application will expose. The bridge checks permission again before invoking the action and waits for the observed state to match. Mark a server-backed operation with `authority: 'server'`. Its plan must supply `confirm(signal)`, returning true only after authoritative acknowledgement. Missing confirmation prevents dispatch.
- One command can be in flight. Cancellation, unregistration and disposal invalidate its result. A timeout never retries the action. Application handlers must honor cancellation and reconcile any pending server work. Disposing closes this session, removes its registrations and aborts pending work. It does not call an undocumented SDK destructor.
- Use `applied` for a verified change and `unchanged` for an already satisfied request. Both include public before and after states. `denied`, `failed` and `stale` carry only the status. Never forward SDK logs, raw errors or unfiltered snapshots to a tool.

## Action matrix

| Primitive | Permitted operation | Verification |
|---|---|---|
| DataTable | Grant `toggle` with `selectionActions()`. Grant `toggleAll` only with `bulk: true` and a complete list. Register `moveColumn` separately for a movable column and index. | Compare committed selected IDs or column order. Never move the selection column. |
| ViewSelection | Same selection grants. Register `clear` separately. Opening an item needs its own permission. | Compare committed selected IDs. Pointer modifiers stay internal. |
| Kanban | Register `moveAction` as `move` on a writable `kanban-board` with authorized targets. Resolve a unique card name or ID, destination and zero-based index. | Read the host's committed column and position. A board without `onItemMove` offers no move. |
| Timeline | Host `moveAction` with an allowed track and day offset. Validate locks, end date and row permissions. | Read back the track and day from the committed span. |
| SortableList | Host `moveAction` with the list ID and index. | Check the resulting list order. |
| SortableLists | Host `moveAction` with an accepted group and index. | Check membership and order in both groups. |
| SortableTree | Host `moveAction` with a parent ID and sibling index. Reject cycles, locked rows and invalid depths. | Check the resulting parent and sibling position. |
| DragDrop | Read only. | Expose no pointer coordinates or implicit drop commands. |

`moveAction` validates a unique item and destination, a nonnegative integer and the expected group and position. The host owns domain constraints, the update and the authorized readback. The four controlled movement examples use this contract without enabling raw drag APIs. See the [browser fixtures](../../../scripts/baseline/agent-checks.mjs) and [Kanban example](../../../apps/web/src/agent/example.ts).
