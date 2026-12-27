import { useState } from 'react';
import {
  Pagination,
  PaginationEllipsis,
  PaginationFirst,
  PaginationItem,
  PaginationLast,
  PaginationLink,
  PaginationList,
  PaginationNext,
  PaginationPrevious,
  type PaginationLinkProps,
} from '@publikit/ui';
import { defineDemo } from '../../kit';

function Pages({ size, ends = false }: { size?: PaginationLinkProps['size']; ends?: boolean }) {
  return (
    <PaginationList>
      {({ items }) => (
        <>
          {ends ? (
            <PaginationItem>
              <PaginationFirst />
            </PaginationItem>
          ) : null}
          <PaginationItem>
            <PaginationPrevious />
          </PaginationItem>
          {items.map((item) => (
            <PaginationItem key={item}>
              {typeof item === 'number' ? <PaginationLink page={item} size={size} /> : <PaginationEllipsis />}
            </PaginationItem>
          ))}
          <PaginationItem>
            <PaginationNext />
          </PaginationItem>
          {ends ? (
            <PaginationItem>
              <PaginationLast />
            </PaginationItem>
          ) : null}
        </>
      )}
    </PaginationList>
  );
}

function Basic() {
  return (
    <Pagination pageCount={24} defaultPage={2}>
      <Pages />
    </Pagination>
  );
}

function Controlled() {
  const [page, setPage] = useState(6);
  return (
    <div className="space-y-3">
      <Pagination aria-label="Search results" total={236} pageSize={20} page={page} onPageChange={setPage}>
        <Pages ends />
      </Pagination>
      <p className="text-center text-sm text-muted-foreground">Page {page} of 12</p>
    </div>
  );
}

function Links() {
  return (
    <Pagination aria-label="Archive" pageCount={8} defaultPage={3} getHref={(page) => `#page-${page}`}>
      <Pages />
    </Pagination>
  );
}

function Window() {
  return (
    <div className="grid gap-4">
      <Pagination aria-label="Wide window" pageCount={40} defaultPage={20} siblings={2} boundaries={2}>
        <Pages />
      </Pagination>
      <Pagination aria-label="Narrow window" pageCount={40} defaultPage={20} siblings={0}>
        <Pages />
      </Pagination>
    </div>
  );
}

const LINK_SIZES = ['icon', 'icon-sm', 'icon-xs'] as const;

function LinkSizes() {
  return (
    <div className="grid gap-3">
      {LINK_SIZES.map((size) => (
        <Pagination key={size} aria-label={`Pagination, size ${size}`} pageCount={5} defaultPage={2} className="mx-0 justify-start">
          <Pages size={size} />
        </Pagination>
      ))}
    </div>
  );
}

function CustomText() {
  return (
    <Pagination aria-label="Articles" pageCount={9} defaultPage={4}>
      <PaginationList>
        <PaginationItem>
          <PaginationPrevious text="Newer articles" aria-label="Go to newer articles" />
        </PaginationItem>
        <PaginationItem>
          <PaginationNext text="Older articles" aria-label="Go to older articles" />
        </PaginationItem>
      </PaginationList>
    </Pagination>
  );
}

function Edges() {
  return (
    <div className="grid gap-4">
      <Pagination aria-label="First page" pageCount={3}>
        <Pages ends />
      </Pagination>
      <Pagination aria-label="Single page" pageCount={1}>
        <Pages />
      </Pagination>
      <Pagination aria-label="Disabled" pageCount={6} defaultPage={3} disabled>
        <Pages />
      </Pagination>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Pagination',
  description:
    'Pages of a list on the UI SDK pagination: it works out which pages to show, and its parts are buttons, or links with `getHref`.',
  covers: [
    'Pagination',
    'PaginationList',
    'PaginationItem',
    'PaginationLink',
    'PaginationPrevious',
    'PaginationNext',
    'PaginationFirst',
    'PaginationLast',
    'PaginationEllipsis',
  ],
  stories: [
    { name: 'Basic', description: 'Uncontrolled: `pageCount` and `defaultPage`.', render: Basic },
    { name: 'Controlled', description: '`total` + `pageSize`, with first and last steps.', render: Controlled },
    { name: 'Links', description: '`getHref` turns pages and steps into anchors.', render: Links },
    { name: 'Siblings and boundaries', render: Window },
    { name: 'Link sizes', description: '`size` on `PaginationLink` takes the Button sizes.', render: LinkSizes },
    { name: 'Custom text', description: '`text` on the previous and next steps.', render: CustomText },
    { name: 'Ends and disabled', description: 'A step at its end dims and does nothing.', render: Edges },
  ],
});
