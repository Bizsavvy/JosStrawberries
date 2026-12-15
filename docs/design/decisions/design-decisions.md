# Design decisions

Each decision has an ID, the choice, and the reason. Newest at the bottom.

| ID | Date | Decision | Why |
| --- | --- | --- | --- |
| DD-001 | 14 Dec 2026 | **Leaf green** (`#3a9a2c`) is the brand color. Buttons use the darker step `#2a861c`. Strawberry red is for the logo and landing page only. | Chosen by the designer. Green matches "Greens" and fresh produce. Red buttons would look like errors next to temperature alerts. The exact brand green fails white text (3.6:1), so fills use step 600 (4.6:1). |
| DD-002 | 14 Dec 2026 | **Host Grotesk** is the only font, self-hosted, Latin file only (20 kB). | Chosen by the designer. One variable file keeps the download small on weak networks. |
| DD-003 | 14 Dec 2026 | Surfaces carry a **faint brand tint**. The page is the lightest tone; cards are one step darker; controls on cards one step darker again. Cards have no border or shadow. | Chosen by the designer. One brand, not multi-tenant, so a brand tint suits it. Tone steps separate cards without border noise. |
| DD-004 | 14 Dec 2026 | Spacing, radius and type use **golden-ratio scales**, with a **1 px spacing base** in Tailwind so class numbers equal pixels. | The designer's standing preference. Pixel class names match the design numbers. Cost: every new shadcn component must be converted (`scripts/shadcn-px.mjs`). |
| DD-005 | 14 Dec 2026 | Success is **teal green** (hue 168), not brand green. | A "Completed" badge must not look like a button. Badges also carry an icon and words. |
| DD-006 | 14 Dec 2026 | Components are **shadcn/ui on Radix**, restyled. Lucide icons. | The designer asked for shadcn. Radix is the most proven base. Central Icons is not licensed for this project. |
| DD-007 | 14 Dec 2026 | Phones use a **floating tab bar**. The owner's **New booking** action sits beside it as its own circle. | The designer's standing preference. Owners book for walk-in farmers often, so it is the main action, not a destination. |
| DD-008 | 14 Dec 2026 | **Bottom sheets** for filters, price details and pickers; **dialogs** only for decisions that cost money or cannot be undone. | Sheets keep the user in place on a phone (R-001). Dialogs interrupt, so we keep them for real decisions. |
| DD-009 | 14 Dec 2026 | Use the **native `<select>` and `type="date"`** inputs. | They open the phone's own pickers: light, fast and familiar on cheap Android phones. |
| DD-010 | 14 Dec 2026 | Sheets put focus on **Close**; dialogs put focus on **the dialog itself**. | Focus must never land on "Book and pay" or "Cancel booking", where one press of Enter spends money or loses a booking. |
| DD-011 | 14 Dec 2026 | Status words are defined once in `lib/status.ts` (see the design system). `IN_PROGRESS` reads "In storage" for a cold room and "On the way" for a vehicle. | One API status means different things for the two unit types. Plain words, used the same everywhere. |
| DD-012 | 14 Dec 2026 | **Light mode only** for the MVP. | Time. Dark mode needs its own surface scale and contrast checks. |
| DD-013 | 14 Dec 2026 | Result cards show the **total price for the whole booking**, not only a daily rate. | R-001: the clearest apps show the total. Farmers need to know the full cost before they commit (PRD goal 1). |
| DD-014 | 15 Dec 2026 | The landing page hero holds the **farmer search** (cold room or vehicle, where, produce, amount) with **Find cold storage**. Owners get a text link under it and their own dark green band lower down. | R-003: marketplaces put the main job in the hero. Most visitors are farmers. PRD L3 needs routes for both. |
| DD-015 | 15 Dec 2026 | "How it works" shows four steps for farmers and four for owners. Phones show one list at a time with a segmented control. Desktop shows both side by side. | PRD L2. A vertical numbered list fits 360 px (R-003). |
| DD-016 | 15 Dec 2026 | The landing page states **no numbers we cannot prove** (no "5,000+ farmers", no spoilage rates). Trust comes from how the product works: held payment, live readings, total price up front. | Most moodboard references lead with stats. We have no users yet, and made-up figures would break trust. |
| DD-017 | 15 Dec 2026 | Landing photos are **AI-generated placeholders** (Figma AI). Replace them with real photos of Jos farmers, cold rooms and vehicles before launch. | The moodboard photos belong to other people. Generated photos show the intended mood for the progress screenshots. |
| DD-018 | 15 Dec 2026 | New text style **Lead/20** (20/28, regular) for intro paragraphs on wide screens. In code: `text-20 font-normal`. | 16 px intro text looked weak beside a 53 px headline at 1440 px. |
| DD-019 | 15 Dec 2026 | **No eyebrows**: no small labels or pills above headlines. Removed "For farmers and cold storage owners", "The problem" and "For cold storage owners" from the landing page. | The designer's rule. Headlines carry each section alone. Badges are kept for statuses. |
