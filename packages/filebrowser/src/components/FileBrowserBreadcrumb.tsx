import { Fragment, useEffect, useRef, useState } from 'react';
import {
  Breadcrumb,
  BreadcrumbEllipsis,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@publikit/ui';
import { cn } from '@publikit/utils';
import { useFileBrowserContext } from '../lib/context';

export type FileBrowserBreadcrumbProps = {
  /**
   * Longest path shown whole. A longer one keeps the root and the last `maxItems - 1` folders,
   * with an ellipsis button that shows the rest. Default 4.
   */
  maxItems?: number;
  className?: string;
};

/** The path to the open folder; every crumb but the last opens its folder. */
export function FileBrowserBreadcrumb({ maxItems = 4, className }: FileBrowserBreadcrumbProps) {
  const { breadcrumbs, labels, busy, onNavigate } = useFileBrowserContext('FileBrowserBreadcrumb');
  const [expandedPath, setExpandedPath] = useState<string | null>(null);
  const focusRevealedRef = useRef(false);
  const navRef = useRef<HTMLElement>(null);
  const pathKey = JSON.stringify(breadcrumbs.map((crumb) => crumb.id));
  const limit = Number.isFinite(maxItems) ? Math.max(2, Math.floor(maxItems)) : 4;
  const collapsed = breadcrumbs.length > limit && expandedPath !== pathKey;
  const tailStart = collapsed ? breadcrumbs.length - (limit - 1) : 1;

  // The ellipsis button leaves the page when pressed; focus moves to the first folder it revealed.
  useEffect(() => {
    if (!focusRevealedRef.current) return;
    focusRevealedRef.current = false;
    navRef.current?.querySelector<HTMLElement>('[data-crumb-index="1"]')?.focus();
  });

  return (
    <Breadcrumb ref={navRef} aria-label={labels.breadcrumb} className={className}>
      <BreadcrumbList>
        {breadcrumbs.map((crumb, index) => {
          if (collapsed && index > 0 && index < tailStart) {
            return index === 1 ? (
              <Fragment key="ellipsis">
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <button
                    type="button"
                    disabled={busy}
                    aria-label={labels.showFullPath}
                    className="grid size-8 place-items-center rounded-sm transition-colors motion-reduce:transition-none hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    onClick={() => {
                      setExpandedPath(pathKey);
                      focusRevealedRef.current = true;
                    }}
                  >
                    <BreadcrumbEllipsis />
                  </button>
                </BreadcrumbItem>
              </Fragment>
            ) : null;
          }
          const isLast = index === breadcrumbs.length - 1;
          return (
            <Fragment key={`crumb:${crumb.id}`}>
              {index > 0 ? <BreadcrumbSeparator /> : null}
              <BreadcrumbItem className="min-w-0">
                {isLast ? (
                  <BreadcrumbPage aria-current="location" dir="auto" className="truncate font-medium">
                    {crumb.name}
                  </BreadcrumbPage>
                ) : (
                  <BreadcrumbLink
                    render={<button type="button" dir="auto" disabled={busy} data-crumb-index={index} />}
                    className={cn(
                      'min-h-8 min-w-8 max-w-48 truncate motion-reduce:transition-none rounded-sm hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      'disabled:pointer-events-none',
                    )}
                    onClick={() => onNavigate(crumb.id)}
                  >
                    {crumb.name}
                  </BreadcrumbLink>
                )}
              </BreadcrumbItem>
            </Fragment>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
