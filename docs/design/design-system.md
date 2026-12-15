# Design system

Last updated: 15 December 2026

This file is the source of truth for how the Jos Strawberries and Grains web app looks and reads. The code that applies it is in `apps/web/src/index.css` (tokens) and `apps/web/src/components/ui/` (components). To see every token and component on one page, run the app and open `/design-system`.

## Principles

1. **Phone first.** Farmers use cheap Android phones on weak networks. Design at 360 px wide first. Keep downloads small.
2. **Clear before clever.** Plain words, big tap targets, one main action per screen.
3. **Calm surfaces.** Separate things with space and tone, not with borders and shadows.
4. **Never color alone.** Every status has a word and an icon as well as a color.
5. **The price is always visible.** A farmer sees the total in naira before any step that costs money.

## Foundations

### Color

The brand color is leaf green, `#3a9a2c`. Strawberry red `#e2334f` is for the logo, illustrations and the landing page only. It is never a button, a status or text, because red reads as an error and this app has temperature alerts.

All scales were made with the OKLCH lightness method, so each step number has the same lightness in every color family.

**Brand (leaf green)**

| Step | Hex | Use |
| --- | --- | --- |
| 50 | `#f2f8f1` | |
| 100 | `#e5f1e3` | `primary-soft`: selected chips and choice cards |
| 300 | `#aad1a3` | Decoration |
| 500 | `#3a9a2c` | The exact brand color. Icons and focus rings only (3.6:1 on white) |
| 600 | `#2a861c` | `primary`: button fill under white text (4.6:1) |
| 700 | `#1a6d0a` | `primary-hover`, and `primary-strong` text on `primary-soft` (5.6:1) |

The full 50–950 ramps for brand and neutral are in `index.css` as `brand-*` and `neutral-*`.

**Surfaces.** The page is the lightest tone. Each container nested inside it is one step darker (Material 3 surface containers). Every surface carries a faint trace of the brand green.

| Token | Hex | Use |
| --- | --- | --- |
| `field` | `#ffffff` | Text field fill |
| `background` | `#fbfdfa` | Page |
| `surface` | `#f1f5ef` | Cards, sheets, dialogs |
| `surface-high` | `#e4ece1` | Controls on a card, secondary buttons, skeletons |
| `surface-highest` | `#dae2d7` | Controls inside a sheet |
| `border` | `#c7cec4` | Dividers only |
| `input` | `#878d85` | Field outlines (3.1:1 on `surface`) |

**Text.** `foreground` `#202521` for body text. `muted-foreground` `#59605a` for secondary text (5.9:1 on `surface`). Placeholder text uses `neutral-600` and only sits on white fields (4.6:1).

**Status.** Each status has a fill, a soft tint and a strong text color. Soft tint with strong text passes 4.5:1 in every family.

| Status | Fill | Soft | Strong text | Use |
| --- | --- | --- | --- | --- |
| success | `#008565` | `#e3f1eb` | `#006c51` | Completed, live, money paid |
| warning | `#a16900` | `#ffebd3` | `#835500` | Waiting for payment, in review, readings near the limit |
| danger | `#d92d20` | `#ffe9e5` | `#b72116` | Errors, declined, readings out of range |
| info | `#2563eb` | `#e5eeff` | `#1d55d0` | In storage, on the way, neutral notices |

Success is teal green (hue 168), not brand green (hue 141), so a "Completed" badge does not look like a button.

Light mode only for the MVP. Dark mode needs its own surface scale (darkest page, lighter containers) and is not designed yet.

### Type

One family: **Host Grotesk** (variable, self-hosted, Latin file 20 kB). Sizes follow 16 × 1.272ⁿ.

| Class | Size / line | Use |
| --- | --- | --- |
| `text-53` | 53 / 60 | Landing hero only |
| `text-42` | 42 / 48 | Landing section titles |
| `text-33` | 33 / 40 | Page title on desktop |
| `text-26` | 26 / 32 | Page title on phones |
| `text-20` | 20 / 28 | Section titles, card titles, prices. In regular weight (Figma style Lead/20): intro paragraphs on wide screens |
| `text-16` | 16 / 24 | Body, inputs, buttons |
| `text-13` | 13 / 20 | Helper text, metadata, badges, tab labels |

Rules:

- The smallest text is 13 px. There is no smaller size.
- Inputs are always 16 px, so iPhones do not zoom in on focus.
- Weights: 400 body, 500 labels, 600 titles and buttons, 700 page titles.
- Use `tabular-nums` for prices, weights and readings.

### Spacing

Tailwind's spacing base is set to 1 px, so the class number is the pixel value: `p-17` is 17 px. Use only the golden steps, 4 × 1.618ⁿ:

**4 · 6 · 10 · 17 · 27 · 44 · 72 · 116**

| Space | Use |
| --- | --- |
| 4–6 | Inside a control: icon to label, label to input |
| 10 | Between related items, small padding |
| 17 | Screen margin on phones, card padding, between fields |
| 27 | Between groups, screen margin on tablets |
| 44 | Between sections, minimum touch target |
| 72–116 | Between landing page sections, bottom padding above the tab bar |

Sizes built from steps are allowed. Example: a button is 10 + 24 + 10 = 44 px tall.

### Radius

| Class | Use |
| --- | --- |
| `rounded-4` | Tiny marks |
| `rounded-6` | Checkboxes, segments inside a segmented control |
| `rounded-10` | Buttons, inputs, swatches |
| `rounded-17` | Cards, alerts, choice cards |
| `rounded-27` | Sheets (top corners), dialogs |
| `rounded-full` | Badges, chips, the tab bar, round buttons |

### Elevation

There is one shadow, `shadow-float`. Use it only on layers that float above the page: sheets, dialogs, toasts and the tab bar. Cards never get a shadow or a border.

### Icons

Lucide (`lucide-react`), stroke width 1.75. Central Icons is preferred but is not licensed for this project. Default sizes: 20 px in buttons and fields, 16 px in badges and small buttons, 27 px in choice cards. Decorative icons get `aria-hidden="true"`.

### Motion

Motion is short and has a reason: feedback, showing where something came from, or bringing content into view. GSAP runs it (DD-031). The full plan is in `docs/design/plans/account-menu-motion.md`.

| Pattern | Motion |
| --- | --- |
| Sheet | Slides from its edge, 250 ms ease-out in, 200 ms ease-in out. Scrim fades. |
| Dialog | Fades and scales from 95%, 200 ms in, 150 ms out. |
| Toast | Sonner's default slide. |
| Buttons, chips | Shrink when pressed: `scale(0.97)`, 160 ms ease-out, in CSS (DD-028). |
| Cards that open something | Shrink when pressed: `scale(0.98)`, 160 ms ease-out (DD-028). |
| Landing page blocks | Rise 16 px and fade in when they scroll into view, once, 0.6 s. 0.06 s stagger, 6 items at most (DD-031). Use `data-reveal` and `useReveal()`. |
| Lists in the app | Rows rise 8 px and fade in, 0.3 s, 0.06 s apart. Use `RevealList` in place of `ul`, rendered once the data is there. |
| Tab bar | The active capsule slides to the tapped tab (GSAP Flip, 0.25 s `power2.inOut`). The page's content fades in, 0.15 s. No page slide. |
| Success moment | The icon circle grows from 0.8 (0.4 s `back.out(1.6)`), then the title and text rise 8 px, 0.06 s apart. Use `SuccessMoment`. Only for rare, good moments, such as a paid booking. |
| A note that changes after an action | The new note rises 8 px and fades in, 0.3 s. Never on first load. Use `EnterOnChange`. |
| Trip stages | The newly filled dot scales in from 0.6, 0.2 s. |

With `prefers-reduced-motion`, nothing moves or scales: GSAP motion becomes a 0.15 s fade and the tab capsule jumps (DD-030). CSS transitions become instant (a global rule in `index.css`).

## Figma

The Figma file is [Jos Strawberries & Greens](https://www.figma.com/design/jzxZaRWVxtbsXlV1TBYi16/Jos-Strawberries---Greens). It holds the same tokens as `index.css`: a Color collection (`bg/*`, `text/*`, `icon/*`, `line/*`), a Space collection (`space/*`, `radius/*`), text styles named by size (`Display/53` … `Small/13`, plus `Lead/20`) and the `Shadow/Float` effect. The Components page has Button, Badge, Field, Step, Chip, Icon button, Unit card, the farmer Tab bar, Onboarding header, Choice card, Code box and the Lucide icons used so far. The Farmer app and Owner onboarding pages hold the screens. If you change a token, change it in both places.

## Components

All components live in `apps/web/src/components/ui/`. They started as shadcn/ui (Radix base) and are restyled to this system. Import them with `@/components/ui/<name>`.

| Component | Variants and notes |
| --- | --- |
| Button | `default` (primary), `secondary`, `outline`, `ghost`, `destructive`, `link`. Sizes `default` 44, `sm` 32, `lg` (44, full width), `icon` 44, `icon-sm` 32. One primary button per screen. `sm` only for secondary actions in dense places. |
| Input, Textarea, NativeSelect | 44 px tall, white fill, 3:1 outline, 16 px text. Use the real `<select>` (NativeSelect): it opens the phone's own picker. Use `type="date"` for dates. |
| Field family | `Field`, `FieldLabel`, `FieldDescription`, `FieldError`, `FieldGroup`, `FieldSet`, `FieldLegend`. A `FieldLabel` that wraps a whole `Field` becomes a **choice card** (tappable surface, outlined in green when chosen). |
| InputOTP | Six separate 44 px boxes, numeric keyboard, `one-time-code` autofill. |
| Checkbox, RadioGroup | 20 px visible, 44 px tap area. |
| ToggleGroup | `segment`: segmented control in a 44 px track. `chip`: wrapping filter chips. Selected items get an outline and semibold text, not only a color. |
| Tabs | `segment` or `line` (2 px green underline). |
| Badge, StatusBadge | Pills: `neutral`, `brand`, `success`, `warning`, `danger`, `info`, `outline`. Use `StatusBadge` with `bookingStatusLook()` or `unitStatusLook()` from `@/lib/status`. |
| Alert | `neutral`, `info`, `success`, `warning`, `danger`. Icon + title + description + optional `AlertAction`. |
| Card | `surface` tone, radius 17, padding 17. No border or shadow. |
| Sheet | Bottom sheet by default, with a handle. Use for filters, price details and pickers on phones. Focus lands on Close when it opens. |
| Dialog | Decisions only (confirm, cancel). Focus lands on the dialog itself, never on a button. |
| Toaster (Sonner) | Dark capsule at the top. Short, low-priority feedback only. |
| Empty | Icon circle + title + description + one action. |
| Skeleton, Spinner, Progress | Loading states. Prefer skeletons that match the layout. Progress shows sign-up steps. |

Product components in `apps/web/src/components/`:

| Component | Notes |
| --- | --- |
| `FloatingTabBar` | Phone navigation. A capsule with 3–4 destinations, inset 17 px from the edges. The active tab gets a white capsule and semibold label. An optional main action (for owners: **New booking** for a walk-in farmer) sits beside the bar as its own green circle. Pages that use it need `pb-116`. |
| `StatusBadge` | Status pill with icon and words. |
| `Wordmark` | The letters **JSG**, bold, 20 px, until a real logo exists. Screen readers hear "Jos Strawberries and Grains". |

### Adding a shadcn component

shadcn writes classes for a 4 px spacing base. Convert them, then restyle:

```powershell
npx shadcn@latest add <name>
node scripts/shadcn-px.mjs src/components/ui/<name>.tsx
```

Run both from `apps/web`. The script multiplies spacing numbers by 4, maps radius and text sizes to this scale, and points the `cn` import at `@/lib/utils`. Then round every value to a golden step and apply the color and surface rules above. Never ship the stock look.

`cn` in `@/lib/utils` knows the custom text, radius and shadow names. If you add a token to `index.css`, add it there too, or `cn` will drop it when it merges classes.

## Content rules

Write for a farmer who reads English as a second language.

- **Sentence case** everywhere: "Book this room", not "Book This Room".
- **Buttons start with a verb** and say what happens: "Book and pay", "Add unit", "Search a wider area". Never "Submit", "OK" or "Proceed".
- **Show money in naira** with no decimals: ₦70,000. The API sends kobo; use `formatMoney`.
- **Show times in West Africa Time**: use `formatDateTime`.
- **Weights in kg**, with a thousands separator: 4,500 kg.
- **Errors** say what happened, then what to do: "This room has 4,500 kg free. Enter 4,500 or less."
- **Empty states** say what is missing, why it matters, and give one action.
- **Confirmations** for anything that costs money or cannot be undone state the result: "You get ₦70,000 back within 3 working days."
- **Every field has a visible label.** Placeholders are examples only.
- **No eyebrows.** No small labels or pills above a headline ("The problem", "For owners"). The headline stands alone. Badges are for statuses only.

### Words we use

| Use | Not | Why |
| --- | --- | --- |
| cold room | stationary unit | What farmers call it |
| refrigerated vehicle, vehicle | mobile unit, reefer | Plain words |
| booking | reservation, order | One word everywhere |
| owner | operator, vendor, merchant | Matches the PRD role |
| produce | goods, items | Farmers' word |
| free space | capacity, availability | Plain words |

### Status words

Booking statuses (`bookingStatusLook` in `apps/web/src/lib/status.ts`):

| API value | Users see | Tone |
| --- | --- | --- |
| `PENDING_PAYMENT` | Waiting for payment | warning |
| `AWAITING_OWNER` | Waiting for owner | info |
| `CONFIRMED` | Confirmed | brand |
| `IN_PROGRESS` | In storage (cold room) / On the way (vehicle) | info |
| `COMPLETED` | Completed | success |
| `CANCELLED` | Cancelled | neutral |
| `REJECTED` | Declined by owner | danger |
| `EXPIRED` | Expired | neutral |

Unit statuses (`unitStatusLook`): Draft, In review, Live, Paused, Not approved.

## Accessibility

- Text contrast is at least 4.5:1. Field outlines and focus rings are at least 3:1.
- Touch targets are 44 px, except `sm` buttons (32 px, secondary actions only).
- Focus ring: 2 px brand-500 outline with a 2 px gap, on every focusable element.
- Selected states use an outline or weight change as well as color.
- Sheets and dialogs never put focus on an action that spends money or deletes something.

## Performance

- Font: one variable font file, 20 kB. Fallback is the system font.
- Pages load on demand when they are large (the `/design-system` page is lazy).
- Photos must be resized by the backend and lazy-loaded. Show a tinted placeholder with an icon while they load.
