# Jos Strawberries and Greens: API contract (frontend and backend)

Last updated: 15 December 2026

## About this contract

This document is the agreement between frontend and backend for the Jos Strawberries and Greens MVP. The frontend builds against it on mock data, and the backend builds the same endpoints in NestJS. The product rules behind it are in [prd.md](prd.md). The same contract in OpenAPI 3.1 format is [packages/contract/openapi.yaml](../packages/contract/openapi.yaml).

| Item | Value |
| --- | --- |
| Base URL (local) | `http://localhost:3000/api/v1` |
| Base URL (test server) | `https://<service-name>.onrender.com/api/v1` on Render. The backend developer shares the service name. |
| Live API docs | `/api/docs` (Swagger, from `@nestjs/swagger`) |
| Real-time | Socket.IO at `/realtime` |
| Format | JSON, field names in camelCase |
| Version | `v1` in the path. A breaking change needs a new version or the agreement of both sides. |

How we change the contract:

1. The person who needs a change opens a pull request that changes this file and `openapi.yaml` together.
2. The other side reviews and approves the pull request.
3. After the merge, the backend updates the code and Swagger. The frontend updates its mocks and types.

Adding an optional field to a response is not a breaking change, and needs no agreement. Removing or renaming a field, or changing its type, needs agreement.

### Decisions after the first backend review (15 December)

The first backend build differed from this contract on the points below. These decisions confirm the contract.

1. **Base path.** All endpoints sit under `/api/v1`, so a later version can live beside it.
2. **Money.** Amounts are integer kobo with a `currency` field, as in Conventions. Not decimal naira, and not strings.
3. **Roles.** The roles are `FARMER`, `OWNER` and `ADMIN`. The product serves farmers and the owners of cold rooms and vehicles, so general names such as customer, merchant or transporter do not fit.
4. **Vehicles.** An owner lists a vehicle as a unit, and a farmer books it, the same way as a cold room. See "Search mobile units" and "Bookings". There is no open transport request that drivers accept.
5. **Payments.** For the demo the backend simulates payment. After the demo we connect Bachs (bachs.io). See "Payments and payouts".

## Conventions

Every endpoint follows these rules, so they are not repeated under each endpoint.

| Topic | Rule |
| --- | --- |
| IDs | UUID strings. Bookings also have a short human code, for example `SG-7K2P9`, for SMS and check-in. |
| Money | Integer kobo (1 naira = 100 kobo), with a `currency` field set to `NGN`. Example: ₦2,500 is `250000`. |
| Times | ISO 8601 in UTC, for example `2026-12-15T09:00:00Z`. The frontend shows West Africa Time. |
| Dates | `YYYY-MM-DD` for whole days, such as a cold room start date. |
| Location | `{ "lat": 9.8965, "lng": 8.8583, "address": "...", "state": "Plateau", "lga": "Jos North" }` |
| Auth | `Authorization: Bearer <accessToken>`. Access tokens last 15 minutes. Refresh tokens last 30 days. |
| Roles | `FARMER`, `OWNER`, `ADMIN`. Routes under `/owner` need `OWNER`. Routes under `/admin` need `ADMIN`. |
| Lists | Query `?page=1&limit=20`. Response `{ "data": [...], "meta": { "page": 1, "limit": 20, "total": 57 } }`. |
| Single items | The object itself, with no wrapper. |
| Enums | UPPER_SNAKE_CASE strings. |

### Errors

Every error uses the same shape. The frontend shows `message` and maps `details` to form fields.

```json
{
  "statusCode": 422,
  "error": "VALIDATION_FAILED",
  "message": "Some fields are not valid.",
  "details": [{ "field": "quantityKg", "message": "Must be more than 0." }]
}
```

| Status | `error` code | When |
| --- | --- | --- |
| 400 | `BAD_REQUEST` | The request is malformed. |
| 401 | `UNAUTHORIZED` | No token, or the token expired. The frontend refreshes once, then logs out. |
| 403 | `FORBIDDEN` | The role cannot do this, or the item belongs to someone else. |
| 404 | `NOT_FOUND` | The item does not exist. |
| 409 | `CONFLICT` | The action does not fit the current state. Examples: no free space, or the booking is not in a status that allows it. |
| 422 | `VALIDATION_FAILED` | One or more fields failed validation. |
| 429 | `TOO_MANY_REQUESTS` | Too many log-in attempts or code requests. |
| 500 | `INTERNAL_ERROR` | A server fault. |

Two short fixed lists, `/produce-types` and `/banks`, return `{ "data": [...] }` with no paging.

## Data models

These TypeScript types are the shapes the API sends and receives. The frontend can also import types generated from `openapi.yaml` (see [packages/contract](../packages/contract/README.md)). The backend can keep extra internal fields, but must not send fields that are not listed here without adding them to this file.

### Enums

```typescript
type Role = 'FARMER' | 'OWNER' | 'ADMIN';
type UnitType = 'STATIONARY' | 'MOBILE';
type OwnerUnitTypes = 'STATIONARY' | 'MOBILE' | 'BOTH';           // chosen at onboarding
type ApprovalStatus = 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED' | 'SUSPENDED';
type UnitStatus = 'DRAFT' | 'PENDING_REVIEW' | 'ACTIVE' | 'PAUSED' | 'REJECTED';
type BookingStatus =
  | 'PENDING_PAYMENT'   // created, waiting for payment (space held 15 min)
  | 'AWAITING_OWNER'    // paid, trip waiting for owner to accept (mobile only)
  | 'CONFIRMED'         // paid and accepted, not started
  | 'IN_PROGRESS'       // produce checked in, or trip started
  | 'COMPLETED'         // checked out, or delivery confirmed
  | 'CANCELLED'         // cancelled by farmer or admin
  | 'REJECTED'          // owner rejected the trip
  | 'EXPIRED';          // not paid in time, or owner did not answer
type TripStage = 'EN_ROUTE_TO_PICKUP' | 'PICKED_UP' | 'IN_TRANSIT' | 'DELIVERED';
type PaymentStatus = 'UNPAID' | 'HELD' | 'RELEASED' | 'REFUNDED' | 'FAILED';
type PaymentMethod = 'ONLINE' | 'PAYMENT_LINK' | 'CASH';
type AlertSeverity = 'WARNING' | 'CRITICAL';
type AlertType = 'TEMPERATURE' | 'HUMIDITY' | 'AIR_QUALITY' | 'CARBON_MONOXIDE' | 'DEVICE_OFFLINE';
```

### Users and units

```typescript
interface Money { amount: number; currency: 'NGN' }   // amount in kobo

interface Location {
  lat: number; lng: number;
  address: string; state: string; lga?: string;
}

interface User {
  id: string;
  role: Role;
  fullName: string;
  phone: string;              // E.164, e.g. +2348012345678
  email?: string;
  phoneVerified: boolean;
  createdAt: string;
}

interface OwnerProfile {
  userId: string;
  businessName: string;
  unitTypes: OwnerUnitTypes;
  location: Location;          // business address
  approvalStatus: ApprovalStatus;
  payoutAccount?: { bankCode: string; bankName: string; accountNumberLast4: string; accountName: string };
}

interface ProduceType {
  id: string;                  // e.g. 'tomato'
  name: string;                // e.g. 'Tomato'
  safeRange: { tempMinC: number; tempMaxC: number; humidityMinPct: number; humidityMaxPct: number };
}

interface Unit {
  id: string;
  ownerId: string;
  ownerName: string;           // business name, for display
  type: UnitType;
  name: string;
  description?: string;
  photos: string[];            // image URLs
  status: UnitStatus;
  produceTypeIds: string[];
  capacityKg: number;
  rating?: number;             // 1 to 5, P1
  deviceId?: string;
  stationary?: {               // only when type = STATIONARY
    location: Location;
    pricePerKgPerDay: Money;
  };
  mobile?: {                   // only when type = MOBILE
    vehicleType: string;       // e.g. 'Reefer van'
    plateNumber: string;
    baseLocation: Location;
    serviceStates: string[];   // states it serves
    baseFee: Money;
    pricePerKm: Money;
  };
  createdAt: string;
}
```

### Bookings, payments and readings

```typescript
interface PriceBreakdown {
  lines: { label: string; amount: Money }[];  // e.g. '500 kg x 7 days x ₦20'
  total: Money;                               // what the farmer pays
  commission: Money;                          // shown to owner and admin only
  ownerPayout: Money;                         // shown to owner and admin only
}

interface Booking {
  id: string;
  code: string;                // e.g. 'SG-7K2P9'
  type: UnitType;
  status: BookingStatus;
  unit: Pick<Unit, 'id' | 'name' | 'type' | 'ownerName'>;
  farmer: Pick<User, 'id' | 'fullName' | 'phone'>;
  createdBy: 'FARMER' | 'OWNER';
  produceTypeId: string;
  quantityKg: number;
  stationary?: {
    startDate: string; endDate: string; days: number;
    checkedInAt?: string; checkedOutAt?: string;
  };
  mobile?: {
    pickup: Location; dropoff: Location;
    pickupAt: string;
    distanceKm: number;
    stage?: TripStage;
    stageUpdatedAt?: string;
    deliveredAt?: string;
  };
  price: PriceBreakdown;
  payment: { status: PaymentStatus; method: PaymentMethod; paidAt?: string };
  expiresAt?: string;          // for PENDING_PAYMENT and AWAITING_OWNER
  createdAt: string;
  updatedAt: string;
}

interface Reading {
  deviceId: string;
  unitId: string;
  recordedAt: string;
  temperatureC: number;
  humidityPct: number;
  airQuality: number;          // unit to confirm with hardware team
  coPpm: number;
  gps?: { lat: number; lng: number };   // mobile units
}

interface Device {
  id: string;
  serial: string;
  unitId?: string;
  online: boolean;
  lastSeenAt?: string;
  latestReading?: Reading;
}

interface Alert {
  id: string;
  unitId: string;
  unitName: string;
  type: AlertType;
  severity: AlertSeverity;
  message: string;             // e.g. 'Temperature is 14.2°C. Safe range is 2 to 8°C.'
  value?: number;
  createdAt: string;
  acknowledgedAt?: string;
  resolvedAt?: string;
}

interface Notification {
  id: string;
  title: string;
  body: string;
  link?: string;               // e.g. '/bookings/<id>'
  readAt?: string;
  createdAt: string;
}
```

The farmer never sees `commission` or `ownerPayout`. The backend must leave them out of farmer responses.

## Auth and onboarding

Farmers and owners sign up with a phone number and a password, and confirm the phone with a 6-digit code by SMS. In development, the code `123456` always works, so nobody waits for an SMS.

| Method | Path | Role | Purpose |
| --- | --- | --- | --- |
| POST | `/auth/register` | Public | Create a farmer or owner account and send a code |
| POST | `/auth/otp/verify` | Public | Confirm the phone with the code |
| POST | `/auth/otp/resend` | Public | Send a new code (1 per minute) |
| POST | `/auth/login` | Public | Log in |
| POST | `/auth/refresh` | Public | Get new tokens |
| POST | `/auth/logout` | Any | End the session |
| POST | `/auth/password/forgot` | Public | Send a reset code (P1) |
| POST | `/auth/password/reset` | Public | Set a new password with the code (P1) |
| GET | `/me` | Any | Current user, owner profile and onboarding progress |
| PATCH | `/me` | Any | Update name or email |
| PUT | `/owner/profile` | Owner | Save business details and unit types |
| GET | `/banks` | Owner | List of banks for the payout form |
| POST | `/owner/payout-account/resolve` | Owner | Look up the account name from bank and number |
| PUT | `/owner/payout-account` | Owner | Save the payout account |

### Register

`POST /auth/register`

```json
{ "fullName": "Amina Yusuf", "phone": "+2348012345678", "password": "••••••••", "role": "OWNER" }
```

Response `201`. The user can log in, but `phoneVerified` is `false` until they verify. `role` can only be `FARMER` or `OWNER`. Admins are created by the backend.

```json
{ "user": { "id": "...", "role": "OWNER", "fullName": "Amina Yusuf", "phone": "+2348012345678", "phoneVerified": false, "createdAt": "..." },
  "accessToken": "...", "refreshToken": "..." }
```

`POST /auth/login` takes `{ "phone", "password" }` and returns the same shape with `200`. A wrong phone or password returns `401` with the message "Phone number or password is wrong."

### Current user

`GET /me` returns the user and, for an owner, the profile and onboarding progress. The owner app uses `onboarding` to decide which step to show.

```json
{
  "user": { "id": "...", "role": "OWNER", "fullName": "Amina Yusuf", "phone": "+2348012345678", "phoneVerified": true, "createdAt": "..." },
  "ownerProfile": { "businessName": "Plateau Cold Hub", "unitTypes": "BOTH", "location": { "...": "..." }, "approvalStatus": "PENDING_REVIEW" },
  "onboarding": { "phoneVerified": true, "profileDone": true, "payoutDone": false, "firstUnitDone": false }
}
```

### Owner profile

`PUT /owner/profile`

```json
{ "businessName": "Plateau Cold Hub", "unitTypes": "BOTH",
  "location": { "lat": 9.8965, "lng": 8.8583, "address": "12 Ahmadu Bello Way", "state": "Plateau", "lga": "Jos North" } }
```

The owner can change `unitTypes` later. `unitTypes` only decides which unit forms the app offers first. It does not block the owner from adding the other type.

`PUT /owner/payout-account` takes `{ "bankCode": "058", "accountNumber": "0123456789" }`. The backend resolves and stores the account name, and only ever returns the last 4 digits of the number.

## Units and discovery

Farmers search cold rooms and mobile units with two separate endpoints, because the inputs differ. Search results only include units with status `ACTIVE` whose owner is `APPROVED`.

| Method | Path | Role | Purpose |
| --- | --- | --- | --- |
| GET | `/produce-types` | Public | Produce list with safe ranges, for forms and filters |
| GET | `/units/search/stationary` | Public | Find cold rooms near a place |
| GET | `/units/search/mobile` | Public | Find vehicles for a trip |
| GET | `/units/:id` | Public | Unit details |
| GET | `/units/:id/availability` | Public | Free kg per day for a cold room (P1) |
| POST | `/uploads` | Owner, Admin | Upload one image (multipart field `file`), returns `{ "url" }` |
| GET | `/owner/units` | Owner | My units. Filters: `type`, `status` |
| POST | `/owner/units` | Owner | Add a unit |
| GET | `/owner/units/:id` | Owner | One of my units, with device and latest reading |
| PATCH | `/owner/units/:id` | Owner | Edit a unit |
| POST | `/owner/units/:id/pause` | Owner | Hide from search. Existing bookings continue. |
| POST | `/owner/units/:id/resume` | Owner | Show in search again |
| DELETE | `/owner/units/:id` | Owner | Remove. Returns `409` if the unit has open bookings. |

### Search cold rooms

`GET /units/search/stationary?lat=9.89&lng=8.85&radiusKm=50&produceTypeId=tomato&quantityKg=500&startDate=2026-12-16&endDate=2026-12-23&page=1&limit=20`

`lat`, `lng`, `quantityKg`, `startDate` and `endDate` are required. `radiusKm` defaults to 50. Results come nearest first, and only include units with enough free space for the whole period.

```json
{
  "data": [{
    "unit": { "id": "...", "type": "STATIONARY", "name": "Cold Room A", "ownerName": "Plateau Cold Hub", "photos": ["..."], "capacityKg": 5000,
              "produceTypeIds": ["tomato", "pepper"],
              "stationary": { "location": { "...": "..." }, "pricePerKgPerDay": { "amount": 2000, "currency": "NGN" } } },
    "distanceKm": 4.2,
    "freeCapacityKg": 3200,
    "total": { "amount": 7000000, "currency": "NGN" }
  }],
  "meta": { "page": 1, "limit": 20, "total": 3 }
}
```

### Search mobile units

`GET /units/search/mobile?pickupLat=9.89&pickupLng=8.85&dropoffLat=9.07&dropoffLng=7.49&pickupAt=2026-12-16T07:00:00Z&produceTypeId=tomato&quantityKg=800`

All parameters are required. Results only include vehicles whose `serviceStates` include the pickup state, with `capacityKg` of at least `quantityKg`, and with no other trip at that time. The response has the same shape as cold room search, plus `tripDistanceKm` (pickup to drop-off) and `distanceKm` (vehicle base to pickup).

### Add a unit

`POST /owner/units`. Send `stationary` or `mobile` to match `type`, not both. The new unit gets status `PENDING_REVIEW`. Send `"draft": true` to save it as `DRAFT` instead.

```json
{
  "type": "MOBILE",
  "name": "Reefer Van 1",
  "description": "3-tonne refrigerated van",
  "photos": ["https://.../van.jpg"],
  "produceTypeIds": ["tomato", "leafy-greens"],
  "capacityKg": 3000,
  "mobile": {
    "vehicleType": "Reefer van",
    "plateNumber": "PL 123 JOS",
    "baseLocation": { "lat": 9.8965, "lng": 8.8583, "address": "...", "state": "Plateau" },
    "serviceStates": ["Plateau", "FCT", "Kaduna"],
    "baseFee": { "amount": 1500000, "currency": "NGN" },
    "pricePerKm": { "amount": 50000, "currency": "NGN" }
  }
}
```

Response `201` with the full `Unit`. Editing a price or location of an `ACTIVE` unit keeps it `ACTIVE`. It does not need review again in the MVP.

## Bookings

A booking moves through one set of statuses for both unit types. Only a trip waits for the owner to accept. Each status change is made by one endpoint, and the backend returns `409 CONFLICT` if the booking is not in a status that allows it.

```mermaid
stateDiagram-v2
    [*] --> PENDING_PAYMENT: booking created
    PENDING_PAYMENT --> CONFIRMED: paid, cold room
    PENDING_PAYMENT --> AWAITING_OWNER: paid, trip
    PENDING_PAYMENT --> EXPIRED: not paid in 15 min
    AWAITING_OWNER --> CONFIRMED: owner accepts
    AWAITING_OWNER --> REJECTED: owner rejects, refund
    AWAITING_OWNER --> EXPIRED: no answer in 30 min, refund
    CONFIRMED --> IN_PROGRESS: check-in or picked up
    CONFIRMED --> CANCELLED: farmer cancels, refund
    IN_PROGRESS --> COMPLETED: check-out or delivery confirmed
    COMPLETED --> [*]: payout to owner starts
    EXPIRED --> [*]
    REJECTED --> [*]
    CANCELLED --> [*]
```

A cold room booking goes straight from payment to `CONFIRMED`. A trip stops at `AWAITING_OWNER` until the owner accepts. Every exit after payment starts a refund.

| Method | Path | Role | Purpose |
| --- | --- | --- | --- |
| POST | `/bookings/quote` | Farmer | Get the price and check space, without booking |
| POST | `/bookings` | Farmer | Create a booking (`PENDING_PAYMENT`) |
| GET | `/bookings` | Farmer | My bookings. Filter: `status` |
| GET | `/bookings/:id` | Farmer | One booking |
| POST | `/bookings/:id/cancel` | Farmer | Cancel before check-in or pickup. Full refund if paid. |
| POST | `/bookings/:id/confirm-delivery` | Farmer | Confirm a trip arrived |
| POST | `/bookings/:id/rating` | Farmer | Rate a completed booking, 1 to 5 (P1) |
| GET | `/owner/bookings` | Owner | Bookings on my units. Filters: `unitId`, `type`, `status`, `from`, `to` |
| GET | `/owner/bookings/:id` | Owner | One booking, with commission and payout |
| GET | `/owner/bookings/lookup?code=SG-7K2P9` | Owner | Find a booking by its code at the counter |
| POST | `/owner/bookings/:id/accept` | Owner | Accept a trip |
| POST | `/owner/bookings/:id/reject` | Owner | Reject a trip. Body `{ "reason" }`. Full refund. |
| POST | `/owner/bookings/:id/check-in` | Owner | Produce arrived at a cold room. Body `{ "code" }`. |
| POST | `/owner/bookings/:id/check-out` | Owner | Produce collected. Completes the booking. |
| POST | `/owner/bookings/:id/trip-stage` | Owner | Body `{ "stage": "PICKED_UP" }` |
| GET | `/owner/farmers?phone=+234...` | Owner | Find a farmer by phone for a walk-in booking (P1) |
| POST | `/owner/farmers` | Owner | Create a farmer account `{ "fullName", "phone" }` (P1) |
| POST | `/owner/bookings` | Owner | Book for a walk-in farmer (P1) |

### Quote

`POST /bookings/quote` takes the same body as `POST /bookings`. For a cold room:

```json
{ "unitId": "...", "produceTypeId": "tomato", "quantityKg": 500, "startDate": "2026-12-16", "endDate": "2026-12-23" }
```

For a trip:

```json
{ "unitId": "...", "produceTypeId": "tomato", "quantityKg": 800, "pickupAt": "2026-12-16T07:00:00Z",
  "pickup": { "lat": 9.89, "lng": 8.85, "address": "Farin Gada Market, Jos", "state": "Plateau" },
  "dropoff": { "lat": 9.07, "lng": 7.49, "address": "Wuse Market, Abuja", "state": "FCT" } }
```

Response `200`. If the unit cannot take the booking, `available` is `false` and `reason` says why.

```json
{ "available": true,
  "price": { "lines": [{ "label": "500 kg × 7 days × ₦20", "amount": { "amount": 7000000, "currency": "NGN" } }],
             "total": { "amount": 7000000, "currency": "NGN" } } }
```

Days = `endDate` minus `startDate`. The farmer leaves on `endDate`, so 16 to 23 December is 7 days.

### Create

`POST /bookings` returns `201` with a `Booking` in `PENDING_PAYMENT` and an `expiresAt` 15 minutes ahead. The frontend then starts payment (see [Payments and payouts](#payments-and-payouts)). An unpaid booking becomes `EXPIRED` and frees its space.

### Who moves the status

| From | To | Trigger |
| --- | --- | --- |
| `PENDING_PAYMENT` | `CONFIRMED` | Payment succeeds on a cold room booking (backend, from the payment webhook) |
| `PENDING_PAYMENT` | `AWAITING_OWNER` | Payment succeeds on a trip booking (backend) |
| `PENDING_PAYMENT` | `EXPIRED` | 15 minutes pass with no payment (backend job) |
| `AWAITING_OWNER` | `CONFIRMED` | Owner calls `accept` |
| `AWAITING_OWNER` | `REJECTED` | Owner calls `reject`. Refund starts. |
| `AWAITING_OWNER` | `EXPIRED` | 30 minutes pass with no answer. Refund starts. |
| `CONFIRMED` | `IN_PROGRESS` | Owner calls `check-in`, or sets trip stage `PICKED_UP` |
| `CONFIRMED` | `CANCELLED` | Farmer calls `cancel`. Refund starts. |
| `IN_PROGRESS` | `COMPLETED` | Owner calls `check-out`, or farmer confirms delivery, or 24 hours pass after `DELIVERED` |

When a booking becomes `COMPLETED`, the backend releases the payout to the owner. The trip stage `EN_ROUTE_TO_PICKUP` does not change the status. It only updates `mobile.stage`.

## Payments and payouts

The farmer pays on the payment provider's own checkout page, and only the provider's webhook can mark a booking as paid. These endpoints hide the provider from the frontend. The frontend never talks to the provider directly.

The provider is Bachs (bachs.io). We connect it after the demo. Until then the backend simulates payment behind the same endpoints:

- `POST /bookings/:id/pay` returns a `checkoutUrl` to a simulated checkout page, and a `reference`.
- Paying on that page, or calling `POST /payments/verify` with the reference, marks the booking as paid, the same way a real webhook would.
- The backend still records the held money, the commission and the payout when the booking is completed, so the owner earnings screens work.

The frontend does not change when Bachs replaces the simulation.

| Method | Path | Role | Purpose |
| --- | --- | --- | --- |
| POST | `/bookings/:id/pay` | Farmer | Start payment. Returns the checkout URL. |
| POST | `/payments/verify` | Farmer | Ask the backend to check a payment now. Body `{ "reference" }`. |
| POST | `/webhooks/payments` | Provider | Payment events. The backend checks the signature. Not for the frontend. |
| GET | `/owner/earnings` | Owner | Totals: held, paid out, commission |
| GET | `/owner/payouts` | Owner | List of payouts |

### Payment steps

1. The frontend calls `POST /bookings/:id/pay` with `{ "callbackUrl": "https://<frontend>/bookings/<id>/payment-return" }`.
2. The backend returns `{ "reference": "SGP-...", "checkoutUrl": "https://..." }`. The frontend sends the farmer to `checkoutUrl`.
3. The farmer pays. The provider sends the farmer back to `callbackUrl?reference=SGP-...`.
4. The provider calls `POST /webhooks/payments`. The backend sets the payment to `HELD` and moves the booking on.
5. On the return page, the frontend calls `POST /payments/verify`, then shows the booking. The webhook can arrive late, so `verify` asks the provider directly.

`POST /payments/verify` returns `{ "status": "HELD", "booking": { ... } }`, or `"FAILED"`, or `"UNPAID"` if the farmer left without paying. In test mode, the provider's test cards work.

### Earnings

`GET /owner/earnings` returns totals for all time and for the current month:

```json
{ "held": { "amount": 7000000, "currency": "NGN" },
  "paidOut": { "amount": 25200000, "currency": "NGN" },
  "commission": { "amount": 2800000, "currency": "NGN" },
  "thisMonth": { "bookings": 12, "paidOut": { "amount": 9000000, "currency": "NGN" } } }
```

`held` is money from bookings that are not complete yet. Each payout in `GET /owner/payouts` has `{ id, bookingId, bookingCode, amount, commission, status: 'PENDING' | 'PAID' | 'FAILED', paidAt? }`.

A walk-in booking with method `PAYMENT_LINK` sends the farmer an SMS with a checkout link and then follows the same steps. A booking with method `CASH` is `CONFIRMED` at once and its payment is `RELEASED`, because the owner already has the money. How we collect commission on cash bookings is an open question.

## Readings and alerts

Devices send readings to an MQTT broker, the backend saves them, and the apps read them through the endpoints below and through real-time events. The MQTT part is a contract with the hardware engineers, and they must confirm it.

| Method | Path | Role | Purpose |
| --- | --- | --- | --- |
| GET | `/units/:id/readings/latest` | Owner, Admin, Farmer | Latest reading and device status |
| GET | `/units/:id/readings?from=&to=&interval=1h` | Owner, Admin, Farmer | Readings for a chart. `interval` is `5m`, `1h` or `1d`. |
| GET | `/alerts?unitId=&open=true` | Owner, Admin | Alerts, newest first |
| POST | `/alerts/:id/acknowledge` | Owner, Admin | Mark an alert as seen |

A farmer can read a unit's readings only while they have a `CONFIRMED` or `IN_PROGRESS` booking on it. An owner can read only their own units.

`GET /units/:id/readings` returns one averaged point per interval, so a chart never gets thousands of points:

```json
{ "unitId": "...", "interval": "1h",
  "points": [{ "at": "2026-12-15T08:00:00Z", "temperatureC": 4.6, "humidityPct": 88, "airQuality": 42, "coPpm": 3 }] }
```

### How the backend makes alerts

- It compares each reading with the safe range of the produce in the unit. For a unit with more than one produce type, it uses the narrowest range.
- A reading out of range for 5 minutes makes a `WARNING`. Out of range for 15 minutes, or carbon monoxide above the limit at any time, makes a `CRITICAL`.
- No message from a device for 10 minutes makes a `DEVICE_OFFLINE` alert.
- One open alert per unit and type. The backend updates it, and does not create a new one each minute. It sets `resolvedAt` when readings are back in range.
- A `CRITICAL` alert also sends an SMS to the owner.

The 5-minute, 15-minute and 10-minute values and the carbon monoxide limit are starting values for the team to confirm.

### MQTT messages (hardware to backend)

Each device publishes to topic `sg/devices/<serial>/readings` with QoS 1 (the broker confirms each message), about every 60 seconds:

```json
{ "serial": "SG-DEV-001", "ts": "2026-12-15T09:00:00Z",
  "temperatureC": 4.6, "humidityPct": 88, "airQuality": 42, "coPpm": 3,
  "lat": 9.8965, "lng": 8.8583 }
```

- `lat` and `lng` are only for mobile units. If the device has no correct clock, it leaves out `ts` and the backend uses the time it got the message.
- Each device sets a last will message `offline` on topic `sg/devices/<serial>/status`, and publishes `online` there when it connects. The broker sends the last will when the device drops off.
- Each device has its own broker username and password.
- Until the prototype sends data, a simulator script in the backend publishes the same messages for a few test devices.

## Admin

All admin routes need the `ADMIN` role and return the full objects, commission included. List routes take `page`, `limit` and `q` (text search on names, phone numbers and booking codes).

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/admin/overview` | Totals for the dashboard |
| GET | `/admin/owners?approvalStatus=` | Owners with business details |
| POST | `/admin/owners/:id/approve` | Approve an owner |
| POST | `/admin/owners/:id/reject` | Reject an owner. Body `{ "reason" }`. |
| GET | `/admin/farmers` | Farmers |
| POST | `/admin/users/:id/suspend` | Suspend any user (P1) |
| GET | `/admin/units?type=&status=&ownerId=` | All units |
| POST | `/admin/units/:id/approve` | Approve a unit. It becomes `ACTIVE`. |
| POST | `/admin/units/:id/reject` | Reject a unit. Body `{ "reason" }`. |
| GET | `/admin/bookings?status=&type=&from=&to=` | All bookings |
| POST | `/admin/bookings/:id/release` | Release a held payment to the owner by hand (P1) |
| POST | `/admin/bookings/:id/refund` | Refund a held payment to the farmer by hand (P1) |
| GET | `/admin/payouts?status=` | All payouts |
| GET | `/admin/devices` | All devices with status and latest reading |
| POST | `/admin/devices` | Register a device. Body `{ "serial" }`. Returns broker credentials once. |
| POST | `/admin/devices/:id/link` | Link a device to a unit. Body `{ "unitId" }`. |
| POST | `/admin/devices/:id/unlink` | Unlink a device |
| GET | `/admin/alerts?open=true` | All alerts |
| GET | `/admin/settings` | Platform settings |
| PATCH | `/admin/settings` | Change settings (P1) |

`GET /admin/overview`:

```json
{
  "units": { "stationary": 4, "mobile": 2, "pendingReview": 1 },
  "owners": { "approved": 3, "pendingReview": 2 },
  "farmers": 58,
  "bookings": { "active": 9, "completedThisMonth": 21 },
  "money": { "held": { "amount": 7000000, "currency": "NGN" },
             "commissionThisMonth": { "amount": 2800000, "currency": "NGN" },
             "grossThisMonth": { "amount": 28000000, "currency": "NGN" } },
  "devices": { "online": 3, "offline": 1 },
  "openAlerts": { "warning": 2, "critical": 0 }
}
```

`GET /admin/settings` returns `{ "commissionRatePct": 10, "paymentHoldMinutes": 15, "ownerAcceptMinutes": 30, "autoConfirmDeliveryHours": 24 }`. The numbers in these examples are mock data.

## Real-time events and notifications

The apps get live changes through one Socket.IO connection, built with a NestJS gateway. Each event only goes to users who can see the item, and every event is also readable through a normal endpoint, so a page that reloads loses nothing.

Connect to `/realtime` with `auth: { token: <accessToken> }`. The backend puts each socket into rooms for its user and role. The client does not join rooms itself.

| Event | Sent to | Payload |
| --- | --- | --- |
| `booking.updated` | The farmer and the owner of the booking, admins | The full `Booking` |
| `booking.requested` | The owner, when a paid trip waits for them | The full `Booking` |
| `reading.created` | The unit's owner, admins, the farmer with an active booking on the unit | A `Reading` |
| `alert.created` | The unit's owner, admins | An `Alert` |
| `alert.updated` | The unit's owner, admins | An `Alert` (acknowledged or resolved) |
| `device.status` | The unit's owner, admins | `{ "deviceId", "unitId", "online", "lastSeenAt" }` |
| `notification.created` | The user it is for | A `Notification` |

### Notifications

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/notifications` | My notifications, newest first. Response `meta` also has `unread`. |
| POST | `/notifications/:id/read` | Mark one as read |
| POST | `/notifications/read-all` | Mark all as read |

The backend sends an SMS for: booking confirmed, trip accepted or rejected, check-in, trip picked up, trip delivered, refund started, payout paid, and critical alerts. The frontend does not send SMS.

## Build order, mock data and hosting

The backend builds endpoints in the order the frontend needs them, and the frontend uses mocks until each one is live.

| Batch | Due | Endpoints |
| --- | --- | --- |
| 1 | 15 Dec, evening | Auth, `/me`, `/owner/profile`, `/produce-types`, `/uploads`, owner units, both searches, `/units/:id` |
| 2 | 16 Dec | Quote, bookings, all owner booking actions, payments in test mode, payment webhook |
| 3 | 16 Dec | Readings, alerts, MQTT ingest and simulator, Socket.IO events, notifications |
| 4 | 17 Dec, morning | Admin routes, earnings and payouts, banks and payout account, walk-in bookings |

### Mock and seed data

The frontend mocks and the backend seed script use the same data, so screens look the same before and after the switch:

- 1 admin, 2 owners (one with `unitTypes: BOTH`), and 5 farmers.
- 4 cold rooms in Jos and Abuja, and 2 reefer vans.
- Produce types: tomato, pepper, leafy greens, onion, fruits. Safe ranges are placeholders until the hardware engineers give real ones.
- Bookings in every status, so each status screen can be designed and tested.
- 3 simulated devices, one of them offline, and one open warning alert.

The backend developer shares the seed account log-ins in private, not in this repository.

### Hosting

The backend runs on Render. These points affect the API. The reasons and prices are in [prd.md](prd.md#hosting).

- Use a paid Render instance for demo week. A free instance sleeps after 15 minutes without traffic, and while it sleeps it misses device readings, payment webhooks and booking timers.
- The payment webhook URL to give the provider is `https://<service-name>.onrender.com/api/v1/webhooks/payments`.
- Socket.IO works on Render, because Render supports WebSockets.
- The MQTT broker runs outside Render, at a hosted MQTT provider. Devices connect to the broker. The backend connects out to the broker and subscribes to the device topics.
- Booking timers (15-minute payment hold, 30-minute owner reply, 24-hour auto-confirm) run inside the NestJS app with `@nestjs/schedule`. Run one backend instance, or each timer runs once per instance.
- The backend allows requests (CORS) from the frontend's domain, and from `http://localhost` during development.

Render settings for the monorepo: leave the root directory empty. Set the build command to `npm ci && npm run build -w apps/api` and the start command to `npm run start:prod -w apps/api`. Add build filters for `apps/api/**` and `packages/contract/**`, so a change to the contract redeploys the backend and a frontend change does not.

## Open questions

- [x] Payment provider: Bachs (bachs.io), after the demo. Simulated until then. Still to check: can Bachs hold funds and split payouts?
- [ ] How to work out trip distance: straight line, or a maps service with road distance.
- [ ] How to collect commission on cash bookings.
- [ ] Unit and range of the air quality value from the device.
- [ ] Carbon monoxide limit for a `CRITICAL` alert.
- [ ] Which hosted MQTT broker we use, and who sets it up. It cannot run on Render.
- [ ] The Render service name, which sets the test server URL.
