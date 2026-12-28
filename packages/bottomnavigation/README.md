# @publikit/bottomnavigation

Mobile bottom navigation bar. By default, up to five slots fit in the bar. Other destinations open from a "More" button in a bottom drawer. An optional trailing slot holds a user menu or another control. Items use `NavItem` from `@publikit/ui` and share visibility, badge and overflow rules with `@publikit/navigationrail`.

Install `@publikit/bottomnavigation` from npm. Pin all direct Publikit dependencies to the same version.
With `@publikit/cli` installed, run `publikit styles bottomnavigation` to list the CSS imports.

Built on `@publikit/ui` (theme, `NavItem`, `Drawer`, `RoutingAdapter`), `@publikit/hooks` and `@publikit/utils`.

Import the geometry tokens once in the host stylesheet:

```css
@import "@publikit/bottomnavigation/styles.css";
```

It defines `--bottom-navigation-height` (the bar row, default `4rem`) and `--bottom-navigation-inset` (height plus the bottom safe area, plus the floating gap while a floating bar is mounted). The safe area is `--safe-area-bottom` when the host sets it, and otherwise `env(safe-area-inset-bottom)`. Use the inset for anything that must clear the bar — page content, floating trays. The bar pads itself by the safe area, so set `viewport-fit=cover` and it stays above the home indicator. Set `--bottom-navigation-floating-gap` (default `0.75rem`) to change the gap around a floating bar.

The row also respects the physical left and right safe areas in landscape. Set `--safe-area-left` and `--safe-area-right` to override the browser insets. Set geometry variables on the document root so page content, the bar and the portal hosting the drawer share the same values.

## External packages

| Package | Installed by | License | Used for |
|---|---|---|---|
| `lucide-react` | The app | ISC | The More icon and drawer controls |
| `react` | The app | MIT | Runtime of the components |
| `react-dom` | The app | MIT | Peer of `@publikit/ui`, which this package draws with |

## Look

- `variant="docked"` (default): full width, flush with the bottom edge. `variant="floating"`: an inset, rounded bar above the edge.
- Translucent surface (`bg-background/80`, blur, `border-border/60`) in the theme tokens.
- Same item language as the navigation rail: a rounded square behind the icon (`bg-primary/20` when active, muted on hover). `item.activeIcon` swaps in a filled icon while active.
- 20px icons, 10px labels, a visible focus ring; badges sit on the icon box's top-end corner (`-end` / `-top`, so they mirror in RTL).

## Usage

```tsx
import { BottomNavigation } from '@publikit/bottomnavigation';

<BottomNavigation
  config={{ items, getItemBadge }}
  adapters={{ routing }}
  labels={{ navigation: t('navigation.primary'), more: t('navigation.more') }}
  onReselect={() => scrollToTop()}
  trailing={<UserMenu />}
/>
```

- `config.items`: ordered `BottomNavigationItem[]` (`id`, `name`, `href`, `icon`, `activeIcon`, `badge`, `visible`, `pinned`). Pass the whole list; items with `visible: false` are skipped. Keep the array (and its items) referentially stable so unchanged items skip re-rendering.
- `config.maxVisibleItems` caps the number of slots including More (default `5`). The bar measures the space left after padding, gaps and trailing content. It reduces the slot count to keep 44 CSS pixels per target whenever space permits. Leave at least that much room beside your trailing control. Pinned items take priority in list order. If every visible item fits, More disappears.
- `config.getItemBadge`: resolves badges; replaces `item.badge` when set. A badge is a count (`99+` past 99) or `'dot'`; the dot is read as `UiLabels.navBadgeDot`. More shows a dot when any overflow item has a badge, and looks active when the current page is one of them.
- `adapters.routing`: a `RoutingAdapter` (`isActive`, `renderLink`, `onNavigate`) so the bar works with any router.
- `labels.navigation`: accessible name of the landmark (default `Bottom navigation`). `labels.more`: More button label and drawer title (default `More`).
- `features.overflow` defaults to `'more'`. Use `'scroll'` for a single horizontal row with all destinations. The row brings the current link into view on navigation and resize. Scroll snapping defaults to on and can be disabled with `features.scrollSnap`.
- `features.hideOnKeyboard`: slide the bar away (and make it `inert`) while an on-screen keyboard is open (default `true`).
- `onReselect(item)` runs when the user chooses the current destination again, including in More. Forward `onClick` from `renderLink` so reselection and drawer dismissal work with your router.
- `slots.moreIcon`: the More icon (default lucide `Ellipsis`).
- `classNames`: slot classes over `DEFAULT_BOTTOM_NAVIGATION_CLASS_NAMES`; `resolveBottomNavigationClassNames` merges them. The root carries `data-hidden` while hidden.

## Boundaries

- The host supplies navigation and selection through props.
- Which items exist, their order and their badges are the host's.
