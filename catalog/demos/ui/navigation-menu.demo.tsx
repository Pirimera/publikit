import { useState } from 'react';
import { BookOpen, CalendarDays, Newspaper, Rss } from 'lucide-react';
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuIndicator,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuLinkIcon,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from '@publikit/ui';
import { defineDemo } from '../../kit';

const PRODUCTS = [
  { href: '#newsroom', title: 'Newsroom', text: 'Plan, write and publish articles.', icon: Newspaper },
  { href: '#calendar', title: 'Calendar', text: 'Shifts, deadlines and events.', icon: CalendarDays },
  { href: '#feed', title: 'Feed', text: 'Wire services and social sources.', icon: Rss },
  { href: '#docs', title: 'Docs', text: 'Guides and office procedures.', icon: BookOpen },
] as const;

const RESOURCES = [
  { href: '#guides', label: 'Guides' },
  { href: '#changelog', label: 'Changelog' },
  { href: '#status', label: 'Status' },
] as const;

function ProductsPanel() {
  return (
    <ul className="grid w-96 grid-cols-2 gap-1">
      {PRODUCTS.map((product) => (
        <li key={product.href}>
          <NavigationMenuLink href={product.href} className="items-start">
            <NavigationMenuLinkIcon className="mt-0.5">
              <product.icon />
            </NavigationMenuLinkIcon>
            <span className="grid gap-0.5">
              <span className="font-medium">{product.title}</span>
              <span className="text-muted-foreground">{product.text}</span>
            </span>
          </NavigationMenuLink>
        </li>
      ))}
    </ul>
  );
}

function ResourcesPanel() {
  return (
    <ul className="grid w-48 gap-1">
      {RESOURCES.map((resource) => (
        <li key={resource.href}>
          <NavigationMenuLink href={resource.href}>{resource.label}</NavigationMenuLink>
        </li>
      ))}
    </ul>
  );
}

function Items() {
  return (
    <NavigationMenuList>
      <NavigationMenuItem value="products">
        <NavigationMenuTrigger>Products</NavigationMenuTrigger>
        <NavigationMenuContent>
          <ProductsPanel />
        </NavigationMenuContent>
      </NavigationMenuItem>
      <NavigationMenuItem value="resources">
        <NavigationMenuTrigger>Resources</NavigationMenuTrigger>
        <NavigationMenuContent>
          <ResourcesPanel />
        </NavigationMenuContent>
      </NavigationMenuItem>
      <NavigationMenuItem>
        <NavigationMenuLink href="#pricing" className={navigationMenuTriggerStyle()}>
          Pricing
        </NavigationMenuLink>
      </NavigationMenuItem>
    </NavigationMenuList>
  );
}

function Basic() {
  return (
    <NavigationMenu aria-label="Main">
      <Items />
    </NavigationMenu>
  );
}

function CurrentAndDisabled() {
  return (
    <NavigationMenu aria-label="Sections">
      <NavigationMenuList>
        <NavigationMenuItem>
          <NavigationMenuLink href="#overview" current className={navigationMenuTriggerStyle()}>
            Overview
          </NavigationMenuLink>
        </NavigationMenuItem>
        <NavigationMenuItem value="resources">
          <NavigationMenuTrigger>Resources</NavigationMenuTrigger>
          <NavigationMenuContent>
            <ul className="grid w-48 gap-1">
              <li>
                <NavigationMenuLink href="#guides" current>
                  Guides (current)
                </NavigationMenuLink>
              </li>
              <li>
                <NavigationMenuLink href="#changelog">Changelog</NavigationMenuLink>
              </li>
            </ul>
          </NavigationMenuContent>
        </NavigationMenuItem>
        <NavigationMenuItem value="admin">
          <NavigationMenuTrigger disabled>Admin</NavigationMenuTrigger>
          <NavigationMenuContent>
            <ResourcesPanel />
          </NavigationMenuContent>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>
  );
}

function WithIndicator() {
  return (
    <NavigationMenu aria-label="Main with indicator">
      <Items />
      <NavigationMenuIndicator />
    </NavigationMenu>
  );
}

function ClickOnly() {
  return (
    <NavigationMenu aria-label="Main, click only" openOnHover={false} align="center">
      <Items />
    </NavigationMenu>
  );
}

function Controlled() {
  const [value, setValue] = useState<string | null>(null);
  return (
    <div className="space-y-3">
      <NavigationMenu aria-label="Main, controlled" value={value} onValueChange={(next) => setValue(next)}>
        <Items />
      </NavigationMenu>
      <p className="text-sm text-muted-foreground">open item: {value ?? 'none'}</p>
    </div>
  );
}

function OpenByDefault() {
  return (
    <div className="p-6">
      <NavigationMenu aria-label="Main, open" defaultValue="products">
        <Items />
        <NavigationMenuIndicator />
      </NavigationMenu>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Navigation Menu',
  description:
    'Site navigation: buttons that open panels of ordinary links, and plain top-level links styled with `navigationMenuTriggerStyle`. `NavigationMenu` renders its own viewport, which holds the open panel (`side`, `sideOffset`, `align`, `viewportClassName`).',
  covers: [
    'NavigationMenu',
    'NavigationMenuContent',
    'NavigationMenuIndicator',
    'NavigationMenuItem',
    'NavigationMenuLink',
    'NavigationMenuLinkIcon',
    'NavigationMenuList',
    'NavigationMenuTrigger',
    'navigationMenuTriggerStyle',
  ],
  stories: [
    { name: 'Basic', description: 'Two panels and a plain link. Hover or press a trigger.', render: Basic },
    { name: 'Current link and disabled trigger', render: CurrentAndDisabled },
    { name: 'With indicator', description: 'An arrow under the open trigger.', render: WithIndicator },
    {
      name: 'Click only, centered panel',
      description: '`openOnHover={false}` and `align="center"`.',
      render: ClickOnly,
    },
    { name: 'Controlled', render: Controlled },
    {
      name: 'Open by default',
      description: '`defaultValue` opens a panel, so the viewport and indicator are visible without interaction.',
      onDemand: true,
      render: OpenByDefault,
    },
  ],
});
