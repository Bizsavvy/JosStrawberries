// Short names for the API types. They come from packages/contract/openapi.yaml.
// After a contract change, run `npm run contract:types` in the repository root.
import type { components } from '@jos-sg/contract';

type Schemas = components['schemas'];

export type Role = Schemas['Role'];
export type UnitType = Schemas['UnitType'];
export type OwnerUnitTypes = Schemas['OwnerUnitTypes'];
export type ApprovalStatus = Schemas['ApprovalStatus'];
export type UnitStatus = Schemas['UnitStatus'];
export type BookingStatus = Schemas['BookingStatus'];
export type TripStage = Schemas['TripStage'];
export type PaymentStatus = Schemas['PaymentStatus'];

export type PayoutStatus = Schemas['PayoutStatus'];
export type AlertSeverity = Schemas['AlertSeverity'];
export type AlertType = Schemas['AlertType'];

export type Money = Schemas['Money'];
export type Location = Schemas['Location'];
export type PageMeta = Schemas['PageMeta'];
export type ApiErrorBody = Schemas['Error'];

export type User = Schemas['User'];
export type AuthResponse = Schemas['AuthResponse'];
export type Tokens = Schemas['Tokens'];
export type MeResponse = Schemas['MeResponse'];
export type OwnerProfile = Schemas['OwnerProfile'];
export type OwnerProfileInput = Schemas['OwnerProfileInput'];
export type PayoutAccountInput = Schemas['PayoutAccountInput'];
export type Bank = Schemas['Bank'];

export type ProduceType = Schemas['ProduceType'];
export type Unit = Schemas['Unit'];
export type UnitInput = Schemas['UnitInput'];
export type StationarySearchResult = Schemas['StationarySearchResult'];
export type MobileSearchResult = Schemas['MobileSearchResult'];

export type Booking = Schemas['Booking'];
export type PriceBreakdown = Schemas['PriceBreakdown'];
export type QuoteResponse = Schemas['QuoteResponse'];
export type Payout = Schemas['Payout'];

export type Reading = Schemas['Reading'];
export type LatestReading = Schemas['LatestReading'];
export type Device = Schemas['Device'];
export type DeviceCreated = Schemas['DeviceCreated'];
export type Alert = Schemas['Alert'];
export type Notification = Schemas['Notification'];
export type AdminOwner = Schemas['AdminOwner'];
export type AdminOverview = Schemas['AdminOverview'];
export type Settings = Schemas['Settings'];
