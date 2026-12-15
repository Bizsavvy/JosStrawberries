import {
  CircleCheckIcon,
  CircleDashedIcon,
  CircleSlashIcon,
  CircleXIcon,
  ClockIcon,
  HourglassIcon,
  PauseIcon,
  PencilLineIcon,
  SnowflakeIcon,
  TimerOffIcon,
  TruckIcon,
  type LucideIcon,
} from 'lucide-react';
import type { components } from '@jos-sg/contract';

type Schemas = components['schemas'];
export type BookingStatus = Schemas['BookingStatus'];
export type UnitStatus = Schemas['UnitStatus'];
export type StatusTone = 'neutral' | 'brand' | 'success' | 'warning' | 'danger' | 'info';

export interface StatusLook {
  label: string;
  tone: StatusTone;
  icon: LucideIcon;
}

/**
 * The words users see for each booking status. The API names are internal.
 * IN_PROGRESS reads differently for a cold room and for a trip.
 */
export function bookingStatusLook(
  status: BookingStatus,
  unitType: 'STATIONARY' | 'MOBILE' = 'STATIONARY',
  viewer: 'farmer' | 'owner' = 'farmer',
): StatusLook {
  switch (status) {
    case 'PENDING_PAYMENT':
      return { label: 'Waiting for payment', tone: 'warning', icon: ClockIcon };
    case 'AWAITING_OWNER':
      return viewer === 'owner'
        ? { label: 'Waiting for you', tone: 'warning', icon: HourglassIcon }
        : { label: 'Waiting for owner', tone: 'info', icon: HourglassIcon };
    case 'CONFIRMED':
      return { label: 'Confirmed', tone: 'brand', icon: CircleCheckIcon };
    case 'IN_PROGRESS':
      return unitType === 'MOBILE'
        ? { label: 'On the way', tone: 'info', icon: TruckIcon }
        : { label: 'In storage', tone: 'info', icon: SnowflakeIcon };
    case 'COMPLETED':
      return { label: 'Completed', tone: 'success', icon: CircleCheckIcon };
    case 'CANCELLED':
      return { label: 'Cancelled', tone: 'neutral', icon: CircleSlashIcon };
    case 'REJECTED':
      return { label: viewer === 'owner' ? 'You declined' : 'Declined by owner', tone: 'danger', icon: CircleXIcon };
    case 'EXPIRED':
      return { label: 'Expired', tone: 'neutral', icon: TimerOffIcon };
  }
}

/** The words owners and admins see for each unit status. */
export function unitStatusLook(status: UnitStatus): StatusLook {
  switch (status) {
    case 'DRAFT':
      return { label: 'Draft', tone: 'neutral', icon: PencilLineIcon };
    case 'PENDING_REVIEW':
      return { label: 'In review', tone: 'warning', icon: CircleDashedIcon };
    case 'ACTIVE':
      return { label: 'Live', tone: 'success', icon: CircleCheckIcon };
    case 'PAUSED':
      return { label: 'Paused', tone: 'neutral', icon: PauseIcon };
    case 'REJECTED':
      return { label: 'Not approved', tone: 'danger', icon: CircleXIcon };
  }
}
