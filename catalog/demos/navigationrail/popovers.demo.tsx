import { MoreItemsPopover, NavigationCustomizationPopover } from '@publikit/navigationrail';
import { defineDemo, usePreviewEnv } from '../../kit';
import { DemoRouter } from './router';
import { useDemoPath, useDemoRouting } from './route-context';
import { ITEMS, RAIL_LABELS, useRailConfig } from './sample';

function More() {
  const { locale } = usePreviewEnv();
  const path = useDemoPath();
  const routing = useDemoRouting();
  return (
    <div className="flex items-center gap-4">
      <MoreItemsPopover items={ITEMS.slice(4)} routingAdapter={routing} label={RAIL_LABELS[locale].more} />
      <span className="text-xs text-muted-foreground">Current path: {path}</span>
    </div>
  );
}

function MoreShell() {
  return (
    <DemoRouter>
      <More />
    </DemoRouter>
  );
}

function MoreEmpty() {
  return (
    <div className="flex items-center gap-4">
      <MoreItemsPopover items={[]} />
      <span className="text-xs text-muted-foreground">With no items it renders nothing.</span>
    </div>
  );
}

function Customization() {
  const { locale } = usePreviewEnv();
  const { items, customization } = useRailConfig();
  if (!customization) return null;
  return (
    <div className="flex items-start gap-4">
      <NavigationCustomizationPopover
        items={items}
        {...customization}
        labels={RAIL_LABELS[locale].customization}
      />
      <ol className="text-xs text-muted-foreground">
        {items.map((item) => (
          <li key={item.id}>
            {item.name}
            {item.pinned ? ' · pinned' : ''}
            {item.visible === false ? ' · hidden' : ''}
          </li>
        ))}
      </ol>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/navigationrail',
  title: 'Rail popovers',
  description:
    'The two popovers of the rail, exported on their own. They keep the package look on their own and anchor to their trigger; inside the rail they open past its edge.',
  covers: ['MoreItemsPopover', 'NavigationCustomizationPopover'],
  stories: [
    { name: 'More items', description: 'The overflow: a trigger and a grid of the items that did not fit.', render: MoreShell },
    { name: 'More items, empty', render: MoreEmpty },
    {
      name: 'Customization',
      description:
        'Drag or keyboard-reorder, pin, show or hide, reset. Reset while open updates the list immediately. The adjacent list is the host state.',
      render: Customization,
    },
  ],
});
