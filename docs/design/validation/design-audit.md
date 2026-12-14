# Design review audit: design system v1

Date: 15 December 2026. Reviewed in the browser at 360 and 375 px on the `/design-system` page.

## Status: PASS WITH FLAGS

### Summary

The tokens, the 22 restyled shadcn components and the 3 product components work together and follow the system. Every text pair passes 4.5:1 and every control outline passes 3:1. Four defects found during review were fixed. Three flags remain for the screen work.

### Fixed during review

- **[DESIGN-SYSTEM VIOLATION]** The `cn` class merger read `text-20` as a color and dropped it when a color class followed, so titles showed at 16 px. Fixed with an app-level `cn` (`src/lib/utils.ts`) that knows the custom sizes, radii and shadow.
- **[ACCESSIBILITY ISSUE]** The price details sheet put focus on "Book and pay" when it opened. One press of Enter would pay. Close now comes first and takes focus.
- **[ACCESSIBILITY ISSUE]** The cancel dialog put focus on "Cancel booking". The dialog now takes focus itself, and the screen reader reads its title first.
- **[PLATFORM ISSUE]** At 360 px the page header wrapped the wordmark onto two lines. The extra label now hides below 640 px.

### Flags for the screen work

- **[ACCESSIBILITY ISSUE]** `sm` buttons are 32 px tall, below the 44 px target. Use them only for secondary actions in dense lists, never in the farmer booking flow.
- **[DESIGN-SYSTEM VIOLATION]** The floating tab bar and its action button are 60 px tall, which is a derived size (4 + 52 + 4), not a golden step. Accepted, since it holds a 20 px icon and a 20 px label line.
- **[OPTIONAL IMPROVEMENT]** Tab bar items are not equal widths ("Bookings" is wider), because equal widths would clip the label at 360 px. Check again with real labels.

### Not yet checked

- Dark mode (out of scope for the MVP).
- Real photos on weak networks.
- Screen reader pass with TalkBack on a real Android phone.

# Design review audit: landing page

Date: 15 December 2026. Reviewed in Figma: "Landing / Phone 360" and "Landing / Desktop 1440" on the Landing page.

## Status: PASS WITH FLAGS

### Summary

The page meets PRD L1 to L3, and L4 (waitlist) is in as well. Both layouts use only the file's tokens, text styles and components. Every text pair passes 4.5:1: the darkest case is pale green on the deep green band at 6.7:1. Icons on tints and field outlines pass 3:1. There are no invented numbers (DD-016).

### Flags for the build

- **[ACCESSIBILITY ISSUE]** The inline links "List your unit" (hero) and "Log in" (owner band) are 24 px tall. In code, pad them to a 44 px tap area.
- **[UX-WRITING PROBLEM]** The footer has both "Log in" and "Owner log in". If one log-in serves both roles (phone number and code), use one "Log in" link. Check with the backend developer.
- **[DESIGN-SYSTEM VIOLATION]** The phone hero headline uses `text-42`, but the system reserves 42 for landing section titles and 26 for phone page titles. Accepted for the landing hero only.
- **[OPTIONAL IMPROVEMENT]** States not yet designed: the search card with an empty location ("Enter where your produce is"), and the waitlist's sent and failed states.
- **[OPTIONAL IMPROVEMENT]** The photos are AI-generated placeholders (DD-017). Replace them before launch.

# Design review audit: farmer search and unit details

Date: 15 December 2026. Reviewed in Figma, Farmer app page (phone 360): Search, Cold room results, Cold room details, Price details sheet. Built on research R-001 and decisions DD-013 and DD-020 to DD-022.

## Status: PASS WITH FLAGS

### Summary

The screens cover PRD F2 (cold room search with distance, free space and total price), F4 (unit details) and F5 (price breakdown before paying). They reuse the file's tokens and components. The new components are Chip, Icon button, Unit card and the farmer Tab bar. The figures come from the mock data: Cold Room B costs 500 kg × 7 days × ₦18 = ₦63,000.

### Flags

- **[REQUIREMENT VIOLATION]** The live reading on unit details assumes `GET /units/:id` returns the latest reading. The contract only promises readings during an active booking (F8, P1). Ask the backend developer to add it, or hide the block until then.
- **[ACCESSIBILITY ISSUE]** "Use my location", "Change" and "See price details" are under 44 px tall. Pad them to 44 px in code.
- **[OPTIONAL IMPROVEMENT]** States not yet designed: loading results, no cold rooms found, search failed, and a quote that comes back `available: false`.
- **[OPTIONAL IMPROVEMENT]** The map is a placeholder. Pick a map provider before building it.
- **[OPTIONAL IMPROVEMENT]** The vehicle search (F3) and its results are not designed yet.

# Design review audit: owner onboarding

Date: 15 December 2026. Reviewed in Figma, Owner onboarding page (phone 360): Create account, Enter code, What do you have, Business details, Payout account, First unit, In review. Built on research R-002 and decisions DD-023 to DD-026.

## Status: PASS WITH FLAGS

### Summary

The screens follow the PRD onboarding flow and cover O1, O2 and the cold room part of O3. Each step asks for a small group of fields and has one main button at the bottom. Selected choice cards and produce chips show a check mark or outline as well as color. The data matches the mock owner Amina Yusuf (Plateau Cold Hub).

### Flags

- **[REQUIREMENT VIOLATION]** The password helper says "Use at least 8 characters", but the contract sets no rule. Agree the rule with the backend developer.
- **[UX-WRITING PROBLEM]** The PRD asks for "business details", but the contract only stores the name and location. If admins need more (for example a CAC number), add it before launch.
- **[ACCESSIBILITY ISSUE]** "Change number", "Use my location" and "Log in" are under 44 px tall. Pad them to 44 px in code.
- **[OPTIONAL IMPROVEMENT]** States not yet designed: wrong code, code expired, account name not found, the vehicle form, and rejected or suspended owners.
- **[OPTIONAL IMPROVEMENT]** The in-review screen does not say how long a review takes. Add a time once admins agree on one.
