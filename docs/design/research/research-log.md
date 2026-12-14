# Research log

Mobbin research for the Jos Strawberries and Greens web app. Each entry records the question, the searches, what we saw, and the decision it informed. References link to Mobbin.

## R-001: Farmer search, results and unit details

Date: 14 December 2026. Platform: iOS (mobile-first patterns for a responsive web app).

**Question.** How do booking apps let people search by place, dates and amount, compare results, and see the full price before they book?

**Searches.**

- Screens: "parking or storage booking app search results list showing distance, availability and total price"
- Screens: "booking app search form with location, date range and quantity fields"
- Screens: "rental listing detail screen with photos, location map, price breakdown and reserve button"

**What we saw.**

1. **The search sits in one summary bar above the results.** Place, dates and amount collapse into one tappable bar; tapping it edits the search. Seen in [Marriott Bonvoy](https://mobbin.com/screens/3208f58a-efd1-4213-b4a7-cc65261f276e), [IHG](https://mobbin.com/screens/dc4c11e2-746a-45ab-bf5d-db4b8d3aee5a), [Turo](https://mobbin.com/screens/12e496b7-3684-4fe9-b9ed-ceb3b385a754), [Skyscanner](https://mobbin.com/screens/2881151f-90c2-4820-85a7-0512ec3b03a7).
2. **Filters are a row of chips under the bar.** [Turo](https://mobbin.com/screens/12e496b7-3684-4fe9-b9ed-ceb3b385a754), [Google Maps](https://mobbin.com/screens/2a81f624-0abe-44e9-92ac-146324d4601b), [Skyscanner](https://mobbin.com/screens/2881151f-90c2-4820-85a7-0512ec3b03a7), [IHG](https://mobbin.com/screens/dc4c11e2-746a-45ab-bf5d-db4b8d3aee5a).
3. **Result cards lead with the name, then distance, then price.** The best ones show the total for the whole stay as well as the rate: [Navan](https://mobbin.com/screens/0af01228-50ed-4b50-97bd-b3d37a1382b7) ("$203 total incl. tax & fees"), [Turo](https://mobbin.com/screens/12e496b7-3684-4fe9-b9ed-ceb3b385a754) ("$112 excl. taxes & fees"), [Marriott](https://mobbin.com/screens/3208f58a-efd1-4213-b4a7-cc65261f276e) ("Taxes and fees included").
4. **Search forms stack labelled rows with one big button at the bottom.** [IHG](https://mobbin.com/screens/4330e40b-b634-4b1f-9568-bce24c7f20a8) labels each row (Destination, Dates, Rooms & Guests). [World of Hyatt](https://mobbin.com/screens/7ff2b4c9-3e0d-4870-a196-2d8cf7bba9f3) uses steppers for amounts. [Trainline](https://mobbin.com/screens/985b63a8-a4a0-46a1-8d67-b5ed87fb1a5c) groups Where and When into cards.
5. **Detail pages pin the price and the main action to the bottom.** [Airbnb](https://mobbin.com/screens/b7e64cd3-2019-4efd-b6bb-b4b21165b8e3), [Vrbo](https://mobbin.com/screens/b634b73a-4c79-4cfd-a35c-ef31393bd52d), [Booking.com](https://mobbin.com/screens/a9bc7b70-344d-485c-8e5f-d33aa27d2972), [Turo](https://mobbin.com/screens/51acf45f-c426-46b4-8b51-f23ec32bf2f1). Vrbo adds "You will not be charged yet" under the button, and a "Price details" link that opens the breakdown.
6. **Key facts sit in a small grid of icon + label tiles.** [Vrbo](https://mobbin.com/screens/b634b73a-4c79-4cfd-a35c-ef31393bd52d) (bedrooms, sleeps, size), [Booking.com](https://mobbin.com/screens/a9bc7b70-344d-485c-8e5f-d33aa27d2972) (car details).

**Outliers.** [Agoda](https://mobbin.com/screens/4cbce2ae-5386-4c8a-b552-21bfb3510087) packs many coloured promo labels into one card. It is busy and hard to scan on a small screen. We avoid it.

**Decisions informed.** DD-013 (total price on every result card) and DD-008 (bottom sheets for price details and filters). For the unit details screen (next step): pin the price and the main action to the bottom, with a "Price details" link.

## R-002: Owner onboarding

Date: 14 December 2026. Platform: iOS.

**Question.** How do business apps sign up a merchant with a phone number, a code, a business type and business details?

**Searches.**

- Flows: "business or merchant onboarding with phone number sign up, verification code, business details and bank account setup"

**What we saw.**

1. **The business type is chosen from large cards with a title and one line of help.** [PayPal, Create a business account](https://mobbin.com/flows/fa29ae90-59f0-4491-8640-26ac950eaf2f) (Company, Nonprofit), [Airwallex onboarding](https://mobbin.com/flows/cc07156a-a771-4a38-ba3a-bc7b5627495e) (area of interest).
2. **A thin progress bar or step marks at the top show how far along the user is.** [Airwallex](https://mobbin.com/flows/cc07156a-a771-4a38-ba3a-bc7b5627495e), [alias onboarding](https://mobbin.com/flows/475edc15-1ee4-4664-a399-80e2cb97348d).
3. **The code screen repeats the phone number and offers "send another code".** [alias](https://mobbin.com/flows/475edc15-1ee4-4664-a399-80e2cb97348d).
4. **Each step asks for a small group of fields, with one button at the bottom.** [PayPal](https://mobbin.com/flows/fa29ae90-59f0-4491-8640-26ac950eaf2f), [Airwallex](https://mobbin.com/flows/cc07156a-a771-4a38-ba3a-bc7b5627495e).
5. **After sign-up, a calm "finish your profile" screen gives one next action.** [Airwallex](https://mobbin.com/flows/cc07156a-a771-4a38-ba3a-bc7b5627495e) ("Activate account").

**Decisions informed.** The choice card, progress bar and code-entry (OTP) components in the design system. For the onboarding screens (next step): choice cards for "What do you have?", four steps with a progress bar, and "Send another code" on the code screen.
