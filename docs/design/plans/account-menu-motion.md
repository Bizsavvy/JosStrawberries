# Plan: account, log-out, phone menu and motion

Date: 15 December 2026. Deadline for the demo: Thursday morning, 17 December 2026.

This plan covers three gaps found in the demo:

1. People cannot log out, and there is no account or profile page.
2. On a phone, the website header has no menu.
3. The website has almost no motion.

Research for parts 1 and 2 is in the research log, entry R-004.

## What is there today

- The farmer tab bar has an **Account** tab. It opens a page that says "This part of the app is not built yet." (`pages/farmer/FarmerLayout.tsx`, `FarmerComingSoon`).
- The owner tab bar has Home, Bookings, Units and Earnings. Owners have no account page and no way to reach one.
- The admin area uses a placeholder header with no log-out (`app/AreaLayout.tsx`).
- The code can end a session (`endSession` in `lib/auth.ts`), and the contract has `POST /auth/logout`, `PATCH /me` and `PUT /owner/profile`. No screen calls them.
- The landing page header always shows **Log in**, even for someone who is logged in. On a phone it hides "How it works" and "List your unit" and puts nothing in their place (`pages/LandingPage.tsx`, `Header`).
- Motion follows the design system's short list: sheets slide, dialogs fade and scale, toasts slide, and buttons only change color.

## Part 1: account page and log-out

### Where the account page lives

| Who | Path | How they reach it |
| --- | --- | --- |
| Farmer | `/farmer/account` | The Account tab, which exists already. |
| Owner | `/owner/account` (new) | A round button with their initials, top right of Owner Home. The tab bar stays at 4 tabs: at 360 px a fifth tab would not fit its label. |
| Admin | Admin header | A **Log out** button in the header. No account page for now. |

### What the page shows

Patterns seen in Fresha, Agoda, Airalo, Tock and Patreon: the person's name at the top, rows in groups, and **Log out** last in its own group.

**Farmer**

1. Top: initials circle, full name, phone number.
2. **Your details**: Name, Phone (cannot change), Email (optional). Name and email open a sheet to edit them (`PATCH /me`).
3. **Help**: How it works (opens the landing page section), Call support (a `tel:` link; number to confirm with the team).
4. **Log out**, in red text, alone in the last group.

**Owner**: the same, plus a **Your business** group between details and help:

- Business name and location (edit with `PUT /owner/profile`).
- Payout account, shown as bank name and the last 4 digits. Changing it is P1, so it shows the details only.

**Logged-out farmer** (they can search without an account): the Account tab shows "Log in to see your bookings and details", a **Log in** button and a **Create an account** link. This is the Tock pattern.

### How log-out works

1. The person taps **Log out**. A dialog asks:
   - Title: **Log out?**
   - Body: "To log in again, you need your phone number and password."
   - Buttons: **Cancel** and **Log out**.
2. The app sends `POST /auth/logout` with the refresh token. If that call fails (for example, the network is down), the app still logs out on the phone.
3. The app clears the tokens, clears all cached data, and goes to the landing page.
4. A toast says **You're logged out**.

Why a confirm step: logging out is easy to undo, but logging back in needs the password, and many farmers will not remember it. One extra tap costs less than a lost session. Most apps we looked at skip this step and Turo keeps it. This needs your yes (decision DD-027 below).

### Mock work

- `PATCH /me` and `PUT /owner/profile` handlers in `mocks/handlers.ts`.
- `POST /auth/logout` exists already.

## Part 2: phone menu on the website

The menu is for the public website (the landing page) only. The farmer and owner areas use the floating tab bar, so they do not get a hamburger menu.

### Header on a phone (below 1024 px)

- Left: the wordmark.
- Right: the **Log in** button stays visible, because it is the main job. Next to it, a 44 px menu button with the Lucide `Menu` icon. Screen readers hear "Menu".

### The menu

It opens as a sheet from the right, full height, using the existing Sheet component, so it uses the design system's sheet motion.

**Logged out**

- How it works
- List your unit
- Then two buttons at the bottom: **Log in** (outline) and **Create an account** (primary).

**Logged in**

- How it works
- One main button that depends on the role: **Your bookings** (farmer) or **Your business** (owner).
- Account
- Log out (same dialog as in part 1)

The menu closes when a link is tapped. "How it works" scrolls to its section.

### Header for a logged-in person (all screen sizes)

The header shows the role button (**Your bookings** or **Your business**) instead of **Log in**.

## Part 3: motion

### Rules for all motion

- **No motion library.** Use CSS, `tw-animate-css` (already installed) and the browser's View Transitions API. A library such as Motion adds tens of kilobytes, which costs farmers on weak networks.
- Animate only `transform` and `opacity`. These stay smooth on cheap Android phones.
- Add shared tokens to `index.css`:
  - `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)` for things that enter.
  - `--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1)` for things that move on screen.
  - `--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1)` for sheets.
- Everyday app motion stays under 300 ms. Only the landing page and success screens may take longer.
- **Reduced motion**: today every animation becomes instant. Change this to "fades only": when the phone asks for reduced motion, nothing moves or scales, but fades still run at 150 ms. This keeps changes clear without movement.
- Motion is never the only signal. Every change still has text or an icon.

### What gets motion

In order of value:

| # | Where | Today | Why it moves | How often | Motion |
| --- | --- | --- | --- | --- | --- |
| 1 | Buttons, result cards, tab bar items, choice cards (`components/ui/button.tsx`, results pages) | Color change only | Feedback. On a slow phone the press shows at once, before the next screen loads. | Tens of times a day | `:active { transform: scale(0.97) }`, `transition: transform 160ms var(--ease-out)`. Cards use `scale(0.98)`. Changes the "no movement" rule, so it needs DD-028. |
| 2 | Floating tab bar (`components/FloatingTabBar.tsx`) | The active capsule jumps to the new tab | Spatial: shows where you went | Tens of times a day | Give the active capsule `view-transition-name: tab-capsule` and use React Router's `viewTransition` on tab links. The capsule slides to the new tab in 200 ms `var(--ease-in-out)`. The page under it fades in 150 ms. Browsers without View Transitions switch instantly. |
| 3 | Landing page (`pages/LandingPage.tsx`) | All content is still | Explanation. People see it once or twice. | Rare | Hero heading, text and search card rise 8 px and fade in, 400 ms `var(--ease-out)`, 60 ms apart. Later sections fade up 12 px as they scroll into view, once only, using CSS `animation-timeline: view()` (no JavaScript). The steps in "How it works" come in 60 ms apart. The hero photo does not animate, because it is the largest image and must show at once. |
| 4 | Success moments: payment done (`PaymentReturnPage.tsx`, `Outcome`), booking accepted, check-in done, trip delivered | The screen appears flat | Delight, for rare high-value moments | Rare | The icon circle grows from `scale(0.8)` with opacity 0 to full size, 400 ms `var(--ease-out)`. The check mark then draws in, 300 ms. The title fades in 100 ms after. |
| 5 | Loading to content: results lists, booking details | Skeletons swap to content in one jump | Avoids a jarring change | Occasional | Content fades in 150 ms. The first 6 result cards come in 40 ms apart (240 ms at most). Cards after the sixth appear at once. Tapping works at all times. |
| 6 | Trip stages on the owner booking page (`OwnerBookingDetailsPage.tsx`, `TripStages`) | The next dot fills at once | State: shows the trip moved forward | A few times a trip | The new dot fills by scaling in from 0.6, 200 ms `var(--ease-out)`. The line to it grows top to bottom (`scaleY`), 250 ms. |
| 7 | Phone menu, log-out dialog, edit sheets | New | Spatial | Occasional | No new motion. They use the existing Sheet and Dialog rules. |

### What does not get motion, and why

- **Page slides between screens.** Farmers move between tabs often. A slide makes each move feel slow and suggests a depth that is not there. A 150 ms fade is enough (item 2).
- **Counting up prices, totals and earnings.** People read these to decide. A number that moves is harder to trust and to read.
- **Parallax or zoom on the hero photo.** It costs battery and frame rate on cheap phones, and it delays the main image.
- **Shaking a field on an error.** The error text already says what went wrong. A shake adds nothing for screen readers or people who turn motion off.
- **Hover lifts on cards.** Most people use a phone, where hover does not exist. The color change stays for mouse users.
- **Lottie or other animated pictures.** The files are large on weak networks.

## Order of work

Each part is its own pull request.

| PR | Contents | Priority |
| --- | --- | --- |
| A | Log-out, farmer and owner account pages, admin log-out, mock handlers | Must have by Thursday |
| B | Phone menu and logged-in header on the landing page | Must have by Thursday |
| C | Motion base: tokens, reduced-motion change, press feedback (1), tab capsule and page fade (2) | Should have |
| D | Landing page motion (3), success moments (4), loading fades (5), trip stages (6) | Nice to have |

Design first: draw the account page (farmer, owner, logged out), the log-out dialog and the phone menu in the Figma file, then build. If time is short, build PR A and PR B from this plan and add the screens to Figma after.

## Decisions to make

These go into `docs/design/decisions/design-decisions.md` once agreed.

- **DD-027**: Log-out asks to confirm first. Recommended: yes.
- **DD-028**: Buttons and cards scale slightly when pressed. This replaces "Buttons, chips: color change only. No movement." in the design system. Recommended: yes.
- **DD-029**: Owners reach their account from an initials button on Owner Home, not from a fifth tab. Recommended: yes.
- **DD-030**: Reduced motion keeps fades and drops movement, instead of turning everything off. Recommended: yes.
