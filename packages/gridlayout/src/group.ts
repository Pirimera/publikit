import type { GridLayoutEntry, GridLayoutValue } from './core/types';

/** An item that reached another grid, or came from a `GridLayoutSource`. */
export type GridLayoutTransfer = {
  /** The item where it landed, in the size it got there. */
  item: GridLayoutEntry;
  /** The `name` of the grid it left, or `null` when it came from a `GridLayoutSource`. */
  from: string | null;
  /** The `name` of the grid it reached. */
  to: string;
  /** The layout it left, closed up. `null` when it came from a `GridLayoutSource`. */
  fromLayout: GridLayoutValue | null;
  toLayout: GridLayoutValue;
  event?: Event;
  /** Puts the item back. Neither grid changes. */
  cancel: () => void;
  readonly canceled: boolean;
};

/** An item over a grid it isn't part of. */
export type Visitor = {
  entry: GridLayoutEntry;
  label: string;
  from: string | null;
  /** Where the pointer holds it, as parts of its width and height from where rows start. */
  grab: { x: number; y: number };
};

/** What a grid lets others in its group do. */
export type Member = {
  element: () => HTMLElement | undefined;
  name: () => string | undefined;
  /** Whether the item could come in, or is in already. */
  takes: (visitor: Visitor) => boolean;
  holds: (key: string) => boolean;
  /** Shows the item under the pointer. `false` when there is no room. */
  hover: (visitor: Visitor, x: number, y: number) => boolean;
  /** Shows the item for the keyboard, near the cell it had. `false` when there is no room. */
  enter: (visitor: Visitor) => boolean;
  /** Moves the item it shows. `x` and `y` are as on the screen. */
  moveBy: (x: number, y: number) => void;
  leave: () => void;
  layout: () => GridLayoutValue;
  /** Keeps the item it shows. `false` when the host cancels. */
  drop: (event?: Event) => boolean;
  /** Moves the focus to the item's handle once the host rendered it. */
  focus: (key: string) => void;
};

export type Group = ReturnType<typeof createGroup>;

/** Knows the grids that share items. Holds no state, so a drag renders only the grids it is over. */
export function createGroup() {
  const members = new Set<Member>();
  let listener: ((transfer: GridLayoutTransfer) => void) | undefined;
  return {
    /** Tells the host about each transfer from now on. */
    listen(next: typeof listener) {
      listener = next;
    },
    onTransfer: (transfer: GridLayoutTransfer) => listener?.(transfer),
    has: (member: Member) => members.has(member),
    join(member: Member) {
      members.add(member);
      return () => {
        members.delete(member);
      };
    },
    /** The grids in the order of the page. */
    members: () =>
      [...members].sort((a, b) => {
        const [first, second] = [a.element(), b.element()];
        if (!first || !second) return 0;
        return first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
      }),
    /** The grids under a point, innermost first. What lies over a grid hides it. */
    at(doc: Document, x: number, y: number): Member[] {
      const found: Member[] = [];
      for (let el = doc.elementFromPoint(x, y); el; el = el.parentElement) {
        for (const member of members) if (member.element() === el) found.push(member);
      }
      return found;
    },
  };
}

export type Visit = ReturnType<typeof createVisit>;

/** Takes one item through the grids of a group. `self` is the grid it is from. */
export function createVisit(group: Group, visitor: Visitor, dragged?: HTMLElement, self?: Member) {
  let over: Member | null = null;
  const go = (next: Member | null) => {
    if (over && over !== next && group.has(over)) over.leave();
    over = next;
  };
  /** The other grid it is in. A grid that changed or went away in between lost it. */
  const inside = () => (over && group.has(over) && over.holds(visitor.entry.i) ? over : null);
  /** A grid inside the dragged item can't take it. */
  const within = (member: Member) => {
    const el = member.element();
    return el !== undefined && dragged?.contains(el) === true;
  };

  return {
    inside,
    leave: () => go(null),

    /** Follows the pointer. Returns whether another grid shows the item now. */
    point(doc: Document, x: number, y: number): boolean {
      for (const member of group.at(doc, x, y)) {
        if (member === self) break;
        if (within(member) || !member.takes(visitor) || !member.hover(visitor, x, y)) continue;
        go(member);
        return true;
      }
      go(null);
      return false;
    },

    /** Goes to the next or the previous grid that takes the item. Returns `null` when there is none. */
    next(step: 1 | -1): 'home' | 'inside' | null {
      const all = group.members().filter((member) => member === self || (!within(member) && member.takes(visitor)));
      const now = inside() ?? self;
      const at = now ? all.indexOf(now) : step === 1 ? -1 : 0;
      for (let far = 1; far <= all.length; far++) {
        const next = all[(at + step * far + all.length * 2) % all.length];
        if (next === now) return null;
        if (next === self) {
          go(null);
          return 'home';
        }
        if (next.enter(visitor)) {
          go(next);
          return 'inside';
        }
      }
      return null;
    },

    /** Leaves the item in the grid it is in. `false` when a host cancels or the grid is gone. */
    drop(fromLayout: GridLayoutValue | null, event?: Event): boolean {
      const member = inside();
      const to = member?.name();
      const toLayout = member?.layout() ?? [];
      const item = toLayout.find((entry) => entry.i === visitor.entry.i);
      if (!member || to === undefined || !item) {
        go(null);
        return false;
      }
      let canceled = false;
      group.onTransfer({
        item,
        from: visitor.from,
        to,
        fromLayout,
        toLayout,
        event,
        cancel: () => {
          canceled = true;
        },
        get canceled() {
          return canceled;
        },
      });
      if (canceled || !member.drop(event)) {
        go(null);
        return false;
      }
      over = null;
      return true;
    },
  };
}
