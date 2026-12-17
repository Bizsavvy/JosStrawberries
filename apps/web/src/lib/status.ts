import {
  AlertTriangleIcon,
  CircleAlertIcon,
  CircleCheckIcon,
  CircleDashedIcon,
  CircleSlashIcon,
  CircleXIcon,
  ClockIcon,
  HourglassIcon,
  PauseIcon,
  PencilLineIcon,
  ShieldAlertIcon,
  SnowflakeIcon,
  TimerOffIcon,
  TruckIcon,
  WifiIcon,
  WifiOffIcon,
  type LucideIcon,
} from 'lucide-react';
import type { components } from '@jos-sg/contract';

type Schemas = components['schemas'];
export type BookingStatus = Schemas['BookingStatus'];
export type UnitStatus = Schemas['UnitStatus'];
export type ApprovalStatus = Schemas['ApprovalStatus'];
export type PayoutStatus = Schemas['PayoutStatus'];
export type AlertSeverity = Schemas['AlertSeverity'];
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

/** The words admins see for an owner's approval status. */
export function approvalStatusLook(status: ApprovalStatus): StatusLook {
  switch (status) {
    case 'PENDING_REVIEW':
      return { label: 'To review', tone: 'warning', icon: CircleDashedIcon };
    case 'APPROVED':
      return { label: 'Approved', tone: 'success', icon: CircleCheckIcon };
    case 'REJECTED':
      return { label: 'Not approved', tone: 'danger', icon: CircleXIcon };
    case 'SUSPENDED':
      return { label: 'Suspended', tone: 'neutral', icon: ShieldAlertIcon };
  }
}

/** The words owners and admins see for each payout status. */
export function payoutStatusLook(status: PayoutStatus): StatusLook {
  switch (status) {
    case 'PENDING':
      return { label: 'Waiting', tone: 'warning', icon: ClockIcon };
    case 'PAID':
      return { label: 'Paid', tone: 'success', icon: CircleCheckIcon };
    case 'FAILED':
      return { label: 'Failed', tone: 'danger', icon: CircleXIcon };
  }
}

/** Severity badge with icon + word (never color alone). */
export function alertSeverityLook(severity: AlertSeverity): StatusLook {
  switch (severity) {
    case 'CRITICAL':
      return { label: 'Critical', tone: 'danger', icon: CircleAlertIcon };
    case 'WARNING':
      return { label: 'Warning', tone: 'warning', icon: AlertTriangleIcon };
  }
}

/** Device online/offline badge with icon + word. */
export function deviceOnlineLook(online: boolean): StatusLook {
  return online
    ? { label: 'Online', tone: 'success', icon: WifiIcon }
    : { label: 'Offline', tone: 'danger', icon: WifiOffIcon };
}
