# Jos Strawberries and Greens: MVP product requirements

Last updated: 14 December 2026

## Overview

Jos Strawberries and Greens is a marketplace that connects smallholder farmers to cold storage. The MVP lets a farmer find a cold storage unit, book it, and pay for it. It also lets a cold storage owner list units and get paid, minus a platform commission.

Farmers lose a large part of their harvest after harvest because cold storage is expensive, far away, or not built for their produce. The team already built a hardware prototype in Jos. It measures temperature, humidity, air quality and carbon monoxide, and it adjusts the room to the produce inside. The software platform is the missing part, and it is the current build focus.

The platform supports two kinds of cold storage:

- Stationary cold rooms. A farmer books space for a period of time.
- Mobile cold storage units. A farmer books a refrigerated vehicle to move produce from one place to another.

The MVP has four surfaces: a landing page, a farmer app, one cold storage owner app for both kinds of units, and an internal admin app. The backend is Node.js with NestJS. The API contract is in [api-contract.md](api-contract.md).

## Goals and non-goals

The MVP is done when a farmer can book and pay for both kinds of units from start to finish, and the owner and the admin can see and manage that booking.

Goals for the MVP:

1. A farmer finds units near them, sees the price, books, and pays online.
2. An owner signs up once, chooses stationary, mobile, or both, and lists units.
3. An owner accepts and runs bookings, and books for farmers who are not online.
4. The platform holds the payment until the job is complete, then pays the owner minus the commission.
5. Owners, admins and the booking farmer see live readings from the unit, and get alerts when a reading goes out of range.
6. An admin sees all units, owners, bookings, devices and money in one place.

Not in the MVP:

- USSD access and blockchain payments. The team still has to decide on these.
- Direct sale of hardware units to buyers.
- Paid subscription plans for owners.
- Native mobile apps. The MVP is a responsive web app.
- Remote control of the hardware from the platform. The device runs its own control loop.

We measure the MVP after launch with these numbers: farmers who book, bookings completed, kilograms stored, occupancy of each stationary unit, trips completed, and money paid to owners. We do not have targets for these yet.

## Users and roles

The platform has three roles. Each account has one role in the MVP.

| Role | Who they are | What they need |
| --- | --- | --- |
| Farmer | A smallholder farmer or produce trader. Often has a basic phone and weak network. | Find nearby storage or transport, know the price before paying, pay safely, get SMS updates. |
| Owner | A warehouse operator with cold rooms, an operator with refrigerated vehicles, or both. Picks the type at sign-up. | List units, set prices, accept jobs, see unit health, get paid. Book for farmers who walk in. |
| Admin | The internal Jos Strawberries and Greens team. | Approve owners and units, link hardware to units, watch bookings, money and alerts. |

An owner is one account, whatever kind of unit they have. The unit carries the type (stationary or mobile), not the account. An owner who starts with cold rooms can add a vehicle later from the same dashboard.

A farmer who walks into a warehouse does not need a smartphone. The owner creates the farmer account and the booking for them, and the farmer gets updates by SMS.

## MVP scope

The MVP ships four surfaces that share one backend and one API.

| Surface | Users | Main jobs |
| --- | --- | --- |
| Landing page | Public | Explain the product, show how it works for farmers and owners, link to sign-up. |
| Farmer app | Farmer | Search, compare, book, pay, track bookings, see unit readings during a booking. |
| Owner app | Owner | Onboard (stationary, mobile, or both), manage units and prices, handle bookings and trips, book for walk-in farmers, see readings and alerts, see earnings. |
| Admin app | Admin | Approve owners and units, link devices to units, see all bookings, payments and payouts, set the commission rate, see alerts. |

The meeting notes listed a separate logistics app for mobile unit owners. We merged it into the owner app because both groups are cold storage owners, and one owner can have both kinds of units. Only the unit setup and the booking screens differ by type.

## Key user flows

Five flows carry the MVP. The booking status flow, with every branch, is drawn in [api-contract.md](api-contract.md#bookings).

### Owner onboarding

1. The owner signs up with a phone number and a password, then confirms the phone with a one-time code.
2. The owner chooses what they have: stationary cold rooms, mobile units, or both.
3. The owner adds business details and a payout bank account.
4. The owner adds the first unit. The form changes with the unit type.
5. The unit waits for admin approval. After approval, farmers can find it.

### Farmer books a cold room

1. The farmer searches by location, produce type, quantity in kg, and dates.
2. The farmer sees nearby cold rooms with distance, free space and the total price.
3. The farmer opens a unit, checks the details, and books.
4. The farmer pays online. The platform holds the money.
5. The booking is confirmed. The farmer gets an SMS with a booking code.
6. The farmer brings the produce. The owner checks it in with the booking code.
7. The farmer collects the produce. The owner checks it out and the booking completes.
8. The platform pays the owner the price minus the commission.

### Farmer books a mobile unit

1. The farmer enters pickup place, drop-off place, pickup time, produce type and quantity.
2. The farmer sees available vehicles and the price for the trip.
3. The farmer books and pays. The platform holds the money.
4. The owner gets an alert and accepts or rejects the trip. A rejected or expired trip is refunded.
5. The owner updates the trip as it moves: on the way to pickup, picked up, delivered.
6. The farmer confirms delivery, or the platform confirms it 24 hours after the owner marks it delivered.
7. The platform pays the owner the price minus the commission.

### Owner books for a walk-in farmer

1. The owner searches for the farmer by phone number, or creates the farmer account.
2. The owner creates the booking on one of their own units.
3. The farmer pays with a payment link sent by SMS, or pays cash at the facility.
4. The farmer gets SMS updates for the rest of the booking.

### Admin approves and links hardware

1. The admin reviews a new owner and a new unit, then approves or rejects them.
2. The admin links a hardware device to a unit by its serial number.
3. Readings from that device then show on the unit for the owner, the admin, and the farmer with a live booking.

## Functional requirements

P0 items must work by the Thursday deadline. P1 items come next if time allows.

### Landing page

| ID | Requirement | Priority |
| --- | --- | --- |
| L1 | Explains the problem, the product and the two kinds of storage in plain words. | P0 |
| L2 | Shows how it works for farmers and for owners. | P0 |
| L3 | Links to farmer sign-up, owner sign-up and log-in. | P0 |
| L4 | Has a contact or waitlist form. | P1 |

### Farmer app

| ID | Requirement | Priority |
| --- | --- | --- |
| F1 | Sign up and log in with phone number and password. Confirm the phone with a one-time code. | P0 |
| F2 | Search cold rooms by location, produce type, quantity and dates. Results show distance, free space and total price. | P0 |
| F3 | Search mobile units by pickup, drop-off, time, produce type and quantity. Results show the trip price. | P0 |
| F4 | See unit details: photos, address, map, capacity, price, owner name, supported produce. | P0 |
| F5 | See a price breakdown before paying. | P0 |
| F6 | Pay online and see payment status. | P0 |
| F7 | See my bookings with status, booking code and next step. Cancel before check-in or pickup. | P0 |
| F8 | See live readings of the unit during an active booking. | P1 |
| F9 | Confirm a trip delivery. | P1 |
| F10 | Get SMS and in-app notices for each status change. | P0 |
| F11 | Rate the owner after a completed booking. | P1 |

### Owner app

| ID | Requirement | Priority |
| --- | --- | --- |
| O1 | Sign up and log in with phone number and password. Choose stationary, mobile, or both during onboarding. | P0 |
| O2 | Add business details and a payout bank account. | P0 |
| O3 | Add, edit, pause and remove units. Stationary: location, capacity in kg, price per kg per day, produce supported. Mobile: vehicle type, plate number, capacity in kg, base fee, price per km, service area. | P0 |
| O4 | See all bookings, filter by unit, type and status. | P0 |
| O5 | Accept or reject a trip request. | P0 |
| O6 | Check in and check out a cold room booking with the booking code. | P0 |
| O7 | Update trip stage: on the way to pickup, picked up, delivered. | P0 |
| O8 | Find or create a farmer and book for them. Send a payment link or record cash. | P1 |
| O9 | See live readings and alerts for each unit with a device. | P0 |
| O10 | See earnings: held, paid out, and commission. | P1 |
| O11 | See free capacity of each cold room by date. | P1 |

### Admin app

| ID | Requirement | Priority |
| --- | --- | --- |
| A1 | See an overview: units, owners, farmers, bookings, money held, commission earned, open alerts. | P0 |
| A2 | Approve or reject owners and units. | P0 |
| A3 | Register devices and link them to units. | P0 |
| A4 | See and filter all bookings, payments and payouts. | P0 |
| A5 | See all alerts and device status (online or offline). | P0 |
| A6 | Set the commission rate. | P1 |
| A7 | Suspend a user or a unit. | P1 |
| A8 | Release or refund a held payment by hand when a booking is in dispute. | P1 |

## Booking, pricing and payment rules

The farmer pays the full price up front. The platform holds it until the job is complete, then pays the owner the price minus the commission. This is the MVP version of the escrow idea from the meeting. Part payment and blockchain options stay open for later.

### Pricing

- Cold room price = quantity in kg × number of days × the unit's price per kg per day.
- Trip price = the unit's base fee + distance in km × the unit's price per km.
- The backend calculates every price. The frontend never calculates a price. It shows the quote that the backend returns.
- The commission comes out of the owner's payout. The farmer pays the listed price and no extra fee.
- The admin sets the commission rate. Mock data uses 10% until the team agrees on a rate.
- All money is in Nigerian naira (NGN).

### Booking rules

- A cold room booking is confirmed as soon as payment succeeds, if the unit still has the space. The space is reserved for 15 minutes while the farmer pays.
- A trip booking needs the owner to accept it after payment. If the owner does not answer in 30 minutes, the request expires and the farmer gets a full refund.
- A farmer can cancel for a full refund before check-in or pickup. After that, a cancel goes to an admin.
- A cold room booking completes at check-out. What happens when produce stays past the end date is an open question.
- A trip completes when the farmer confirms delivery, or 24 hours after the owner marks it delivered.
- Payout to the owner starts when the booking completes.

The 15-minute hold, 30-minute expiry, 24-hour auto-confirm and 10% commission are starting values. The team can change them.

## Hardware integration

The platform reads data from the devices and raises alerts. It does not control the devices in the MVP.

1. Each device sends a reading about every 60 seconds over GSM to an MQTT broker. MQTT is a light messaging protocol for small devices on weak networks.
2. The backend reads the messages from the broker and saves each reading against the device and its unit.
3. The backend compares each reading with the safe range for the produce in the unit. A reading out of range creates an alert.
4. The backend sends each new reading and alert to open apps in real time, and sends an SMS to the owner for a critical alert.
5. If a device sends nothing for 10 minutes, the backend marks it offline and creates an alert.

Each reading carries temperature (°C), humidity (%), an air quality value, carbon monoxide (ppm), the time, and GPS position for mobile units. The hardware engineers must confirm the message format in [api-contract.md](api-contract.md#mqtt-messages-hardware-to-backend) before they wire it.

The prototype may not stream data by Thursday. The backend must include a simulated device that sends realistic readings, so the demo works without the hardware.

## Non-functional requirements

Many farmers use cheap phones on weak networks, so the apps must stay light and every key event must also reach the farmer by SMS.

- Mobile first. Every farmer and owner screen works on a 360 px wide phone screen.
- Light pages. Images are compressed. List screens load in pages, not all at once.
- SMS for key events: booking confirmed, check-in, trip accepted, trip delivered, payment received, critical alert.
- Clear states. Every screen that loads data has a loading, empty and error state.
- Security. Passwords are hashed. The API uses short-lived access tokens. Each role can only reach its own data. The backend checks the payment provider's webhook signature before it marks a payment as paid.
- Money is stored and sent as whole kobo (1 naira = 100 kobo) to avoid rounding errors.
- Times are stored in UTC and shown in West Africa Time (UTC+1).
- The API publishes live Swagger docs, so the contract and the code stay the same.

## Hosting

The backend runs on Render, which the backend developer chose. For demo week, the backend, the database and the MQTT broker must stay on all the time, so no part can use a free plan.

| Part | Where | Why |
| --- | --- | --- |
| Backend (NestJS) | Render web service, paid instance, from $7/month | A free instance sleeps after 15 minutes without traffic and takes about 1 minute to wake. While it sleeps, it misses device readings, payment webhooks and booking timers. |
| Database (Postgres) | Render Postgres, paid, from $6/month | A free database expires 30 days after it is created. Render deletes it 14 days after that. |
| MQTT broker | A hosted MQTT broker outside Render | Render's docs describe only HTTP and WebSocket traffic for public services, so devices cannot connect to a broker on Render. |
| Timed jobs (payment hold, owner reply, auto-confirm) | Inside the NestJS app, with `@nestjs/schedule` | Render background workers and cron jobs are not on the free plan. Run one backend instance, or each job runs once per instance. |
| Frontend | To decide | The backend must allow requests from the frontend's domain (CORS). |

Prices and limits come from [Render pricing](https://render.com/pricing) and [Render free plan](https://render.com/docs/free), checked on 14 December 2026. Render's nearest region to Nigeria is Frankfurt.

Railway is an option to review after the demo. It can run the backend, Postgres and an MQTT broker in one project, and devices reach the broker through its [public TCP proxy](https://docs.railway.com/reference/tcp-proxy). Its Hobby plan costs $5/month and includes $5 of usage ([Railway pricing](https://docs.railway.com/pricing/plans)). Railway's free plan also sleeps, so it has the same limits as Render's free plan.

## Timeline and owners

All four surfaces must work by Thursday morning, 17 December 2026. The meeting notes say "Thursday 18th December", but the 18th is a Friday, so the team must confirm the date.

| Milestone | Due | Frontend | Backend | Hardware |
| --- | --- | --- | --- | --- |
| Progress screenshots | 15 Dec, 10:00 | Landing page, farmer search and unit details, owner onboarding screens on mock data | Project set up, database schema, auth and units endpoints started, Swagger live | Confirm the MQTT message format |
| Strong progress | 15 Dec, evening | Booking and payment screens, owner unit and booking screens | Auth, units, search, quote and bookings working on a test server | Prototype sends test messages, or the simulator runs |
| Wednesday build | 16 Dec | Admin app, readings and alerts screens, connect screens to the real API | Payments in test mode, owner booking actions, telemetry, alerts, real-time events | Live readings from the Jos prototype if possible |
| All working | 17 Dec, morning | End-to-end test, fixes | Admin endpoints, payouts, fixes | Demo support |

| Area | Owner |
| --- | --- |
| Product design and frontend | @Bizsavvy |
| Backend (Node.js, NestJS) | @Wetshakat |
| Hardware and device data | Hardware engineers |
| Pitch deck | Haye |
| Payment approach (escrow, blockchain) | Blockchain specialist on the team |

Working agreement between frontend and backend:

1. [api-contract.md](api-contract.md) and [openapi.yaml](../packages/contract/openapi.yaml) are the agreement. Any change goes into a pull request that updates both, before the code changes.
2. The frontend builds on mock data that matches the contract, so it never waits for an endpoint.
3. The backend keeps Swagger up to date and shares the test server URL as soon as it runs.
4. Both check in at least twice a day until Thursday.

## Open questions

- [ ] Is the deadline Thursday 17 December or Friday 18 December?
- [x] Which payment provider do we use? Bachs (bachs.io), connected after the demo. The demo uses simulated payment. Still to check: does Bachs support holding funds and split payouts?
- [ ] What commission rate do we charge?
- [ ] Do we price cold rooms per kg, per crate, or per pallet? The MVP assumes per kg.
- [ ] What happens when produce stays past the booking end date?
- [ ] Which SMS provider do we use?
- [ ] Do farmers need the app in Hausa or other local languages?
- [ ] What is the safe range of temperature and humidity for each produce type? The hardware engineers have this data.
- [ ] When does USSD access for farmers without smartphones come in, and how?
- [ ] What role does blockchain play in payments, if any? The blockchain specialist advises. Until then, this PRD proposes full payment up front, held until the job completes.
- [ ] Which hosted MQTT broker do we use for the demo?
- [ ] Where do we host the frontend?
- [ ] Do we stay on Render after the demo, or move to Railway?

Decisions are in [README.md](README.md#decisions).
