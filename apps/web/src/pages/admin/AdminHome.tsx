import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangleIcon,
  ChevronRightIcon,
  CircleAlertIcon,
  CircleCheckIcon,
  UserCheckIcon,
  WarehouseIcon,
  WifiOffIcon,
} from 'lucide-react';
import { RevealList } from '@/components/motion';
import { Skeleton } from '@/components/ui/skeleton';
import { formatMoney } from '@/lib/format';
import type { AdminOverview } from '@/lib/types';
import { cn } from '@/lib/utils';
import { AdminErrorState, AdminPageHeader, AdminStat, adminPaths, adminQueries } from './adminShared';

type NeedsRow = {
  id: string;
  label: string;
  to: string;
  tone: 'danger' | 'warning' | 'neutral';
  icon: typeof CircleAlertIcon;
};

function buildNeedsYou(o: AdminOverview): NeedsRow[] {
  const rows: NeedsRow[] = [];
  if (o.openAlerts.critical > 0) {
    rows.push({
      id: 'critical-alerts',
      label: `${o.openAlerts.critical} critical ${o.openAlerts.critical === 1 ? 'alert' : 'alerts'}`,
      to: `${adminPaths.alerts}?tab=open`,
      tone: 'danger',
      icon: CircleAlertIcon,
    });
  }
  if (o.owners.pendingReview > 0) {
    rows.push({
      id: 'owners-review',
      label: `${o.owners.pendingReview} ${o.owners.pendingReview === 1 ? 'owner' : 'owners'} to review`,
      to: `${adminPaths.approvals}?kind=owners`,
      tone: 'warning',
      icon: UserCheckIcon,
    });
  }
  if (o.units.pendingReview > 0) {
    rows.push({
      id: 'units-review',
      label: `${o.units.pendingReview} ${o.units.pendingReview === 1 ? 'unit' : 'units'} to review`,
      to: `${adminPaths.approvals}?kind=units`,
      tone: 'warning',
      icon: WarehouseIcon,
    });
  }
  if (o.openAlerts.warning > 0) {
    rows.push({
      id: 'warning-alerts',
      label: `${o.openAlerts.warning} ${o.openAlerts.warning === 1 ? 'warning' : 'warnings'}`,
      to: `${adminPaths.alerts}?tab=open`,
      tone: 'warning',
      icon: AlertTriangleIcon,
    });
  }
  if (o.devices.offline > 0) {
    rows.push({
      id: 'offline-devices',
      label: `${o.devices.offline} ${o.devices.offline === 1 ? 'device' : 'devices'} offline`,
      to: adminPaths.devices,
      tone: 'neutral',
      icon: WifiOffIcon,
    });
  }
  return rows;
}

// Admin Overview (PRD A1, DD-033): Needs you first, then totals in three groups. No charts.
export function AdminHome() {
  const overview = useQuery(adminQueries.overview());

  return (
    <div className="flex flex-col gap-27">
      <AdminPageHeader title="Overview" />

      {overview.isPending ? (
        <div aria-busy="true" aria-label="Loading overview" className="flex flex-col gap-27">
          <Skeleton className="h-116 w-full rounded-17" />
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
            <Skeleton className="h-72 rounded-17" />
            <Skeleton className="h-72 rounded-17" />
            <Skeleton className="h-72 rounded-17" />
          </div>
        </div>
      ) : overview.isError ? (
        <AdminErrorState title="Could not load overview" error={overview.error} onRetry={() => overview.refetch()} />
      ) : (
        <OverviewContent o={overview.data} />
      )}
    </div>
  );
}

function OverviewContent({ o }: { o: AdminOverview }) {
  const rows = buildNeedsYou(o);

  return (
    <div className="flex flex-col gap-44">
      <section aria-labelledby="needs-you-title" className="flex flex-col gap-17">
        <h2 id="needs-you-title" className="text-20 font-semibold">
          Needs you
        </h2>
        {rows.length === 0 ? (
          <div className="flex items-center gap-10 rounded-17 bg-surface p-17 text-16">
            <CircleCheckIcon aria-hidden="true" className="size-20 shrink-0 text-success" />
            <span>Nothing needs you right now.</span>
          </div>
        ) : (
          <RevealList className="flex flex-col divide-y divide-border overflow-hidden rounded-17 bg-surface">
            {rows.map(({ id, label, to, tone, icon: Icon }) => (
              <li key={id}>
                <Link
                  to={to}
                  className={cn(
                    'flex min-h-60 items-center gap-17 px-17 py-10 transition-colors hover:bg-surface-high',
                    tone === 'danger' && 'bg-danger-soft text-danger-strong hover:bg-danger-soft/80',
                  )}
                >
                  <Icon
                    aria-hidden="true"
                    className={cn(
                      'size-20 shrink-0',
                      tone === 'danger'
                        ? 'text-danger-strong'
                        : tone === 'warning'
                          ? 'text-warning-strong'
                          : 'text-muted-foreground',
                    )}
                  />
                  <span className="flex-1 text-16 font-semibold">{label}</span>
                  <ChevronRightIcon aria-hidden="true" className="size-20 shrink-0 text-current opacity-70" />
                </Link>
              </li>
            ))}
          </RevealList>
        )}
      </section>

      <section aria-labelledby="totals-title" className="flex flex-col gap-27">
        <h2 id="totals-title" className="text-20 font-semibold">
          Totals
        </h2>

        <div className="flex flex-col gap-27">
          <div className="flex flex-col gap-10">
            <h3 className="text-16 font-semibold text-muted-foreground">Units</h3>
            <dl className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
              <AdminStat label="Cold rooms" value={o.units.stationary} />
              <AdminStat label="Refrigerated vehicles" value={o.units.mobile} />
              <AdminStat label="Units to review" value={o.units.pendingReview} tone={o.units.pendingReview > 0 ? 'warning' : 'default'} />
            </dl>
          </div>

          <div className="flex flex-col gap-10">
            <h3 className="text-16 font-semibold text-muted-foreground">People</h3>
            <dl className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
              <AdminStat label="Approved owners" value={o.owners.approved} />
              <AdminStat label="Owners to review" value={o.owners.pendingReview} tone={o.owners.pendingReview > 0 ? 'warning' : 'default'} />
              <AdminStat label="Farmers" value={o.farmers} />
            </dl>
          </div>

          <div className="flex flex-col gap-10">
            <h3 className="text-16 font-semibold text-muted-foreground">Bookings and money</h3>
            <dl className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
              <AdminStat label="Active bookings" value={o.bookings.active} />
              <AdminStat label="Completed this month" value={o.bookings.completedThisMonth} />
              <AdminStat label="Money held now" value={formatMoney(o.money.held)} />
              <AdminStat label="Gross this month" value={formatMoney(o.money.grossThisMonth)} />
              <AdminStat label="Commission this month" value={formatMoney(o.money.commissionThisMonth)} />
            </dl>
          </div>
        </div>
      </section>
    </div>
  );
}
