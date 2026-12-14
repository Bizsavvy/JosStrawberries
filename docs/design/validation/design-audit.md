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
