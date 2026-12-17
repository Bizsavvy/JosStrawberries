import type { ReactNode } from 'react';
import { queryOptions } from '@tanstack/react-query';
import { AlertCircleIcon, ArrowDownUpIcon, ArrowLeftIcon } from 'lucide-react';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { api, ApiError, unwrap } from '@/lib/api';
import { cn } from '@/lib/utils';

export const adminPaths = {
  overview: '/admin',
  approvals: '/admin/approvals',
  bookings: '/admin/bookings',
  money: '/admin/money',
  devices: '/admin/devices',
  alerts: '/admin/alerts',
  users: '/admin/users',
  settings: '/admin/settings',
};

export const adminQueries = {
  overview: () =>
    queryOptions({
      queryKey: ['admin', 'overview'],
      queryFn: () => unwrap(api.GET('/admin/overview')),
      refetchOnWindowFocus: true,
    }),
  owners: (params?: { approvalStatus?: 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED' | 'SUSPENDED'; q?: string }) =>
    queryOptions({
      queryKey: ['admin', 'owners', params ?? {}],
      queryFn: () =>
        unwrap(
          api.GET('/admin/owners', {
            params: { query: { limit: 100, ...params } },
          }),
        ),
    }),
  units: (params?: { type?: 'STATIONARY' | 'MOBILE'; status?: 'DRAFT' | 'PENDING_REVIEW' | 'ACTIVE' | 'PAUSED' | 'REJECTED'; ownerId?: string; q?: string }) =>
    queryOptions({
      queryKey: ['admin', 'units', params ?? {}],
      queryFn: () =>
        unwrap(
          api.GET('/admin/units', {
            params: { query: { limit: 100, ...params } },
          }),
        ),
    }),
  bookings: (params?: {
    status?: 'PENDING_PAYMENT' | 'AWAITING_OWNER' | 'CONFIRMED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | 'REJECTED' | 'EXPIRED';
    type?: 'STATIONARY' | 'MOBILE';
    from?: string;
    to?: string;
    q?: string;
  }) =>
    queryOptions({
      queryKey: ['admin', 'bookings', params ?? {}],
      queryFn: () =>
        unwrap(
          api.GET('/admin/bookings', {
            params: { query: { limit: 100, ...params } },
          }),
        ),
    }),
  payouts: (params?: { status?: 'PENDING' | 'PAID' | 'FAILED' }) =>
    queryOptions({
      queryKey: ['admin', 'payouts', params ?? {}],
      queryFn: () =>
        unwrap(
          api.GET('/admin/payouts', {
            params: { query: { limit: 100, ...params } },
          }),
        ),
    }),
  devices: () =>
    queryOptions({
      queryKey: ['admin', 'devices'],
      queryFn: () => unwrap(api.GET('/admin/devices', { params: { query: { limit: 100 } } })),
    }),
  alerts: (params?: { open?: boolean; unitId?: string }) =>
    queryOptions({
      queryKey: ['admin', 'alerts', params ?? {}],
      queryFn: () =>
        unwrap(
          api.GET('/admin/alerts', {
            params: { query: { limit: 100, ...params } },
          }),
        ),
    }),
  farmers: (q?: string) =>
    queryOptions({
      queryKey: ['admin', 'farmers', q ?? ''],
      queryFn: () =>
        unwrap(
          api.GET('/admin/farmers', {
            params: { query: { limit: 100, ...(q ? { q } : {}) } },
          }),
        ),
    }),
  settings: () =>
    queryOptions({
      queryKey: ['admin', 'settings'],
      queryFn: () => unwrap(api.GET('/admin/settings')),
    }),
};

// ---------------------------------------------------------------- Layout helpers

export function AdminPageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-10 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex flex-col gap-4">
        <h1 className="text-26 font-bold lg:text-33">{title}</h1>
        {description && <p className="text-16 text-muted-foreground">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function AdminStat({
  label,
  value,
  tone = 'default',
}: {
  label: string;
  value: ReactNode;
  tone?: 'default' | 'warning' | 'danger';
}) {
  return (
    <div className="flex flex-col gap-4 rounded-17 bg-surface p-17">
      <dt className="text-13 text-muted-foreground">{label}</dt>
      <dd
        className={cn(
          'text-26 font-bold tabular-nums',
          tone === 'danger' && 'text-danger-strong',
          tone === 'warning' && 'text-warning-strong',
        )}
      >
        {value}
      </dd>
    </div>
  );
}

export function AdminErrorState({
  title = 'Could not load this page',
  error,
  onRetry,
}: {
  title?: string;
  error?: unknown;
  onRetry: () => void;
}) {
  const message =
    error instanceof ApiError
      ? error.message
      : 'Check your connection and try again.';
  return (
    <div role="alert" className="flex flex-col items-start gap-10 rounded-17 bg-surface p-27">
      <div className="flex items-center gap-10 text-danger-strong">
        <AlertCircleIcon aria-hidden="true" className="size-20 shrink-0" />
        <p className="text-16 font-semibold">{title}</p>
      </div>
      <p className="text-16 text-muted-foreground">{message}</p>
      <Button variant="secondary" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}

export function AdminEmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <Empty className="bg-surface">
      <EmptyMedia>{icon}</EmptyMedia>
      <EmptyHeader>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
      {action && <EmptyContent>{action}</EmptyContent>}
    </Empty>
  );
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div aria-busy="true" aria-label="Loading" className="flex flex-col gap-10">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-72 w-full rounded-17" />
      ))}
    </div>
  );
}

// ---------------------------------------------------------------- Data table (desktop table + mobile cards)

export interface Column<T> {
  key: string;
  header: string;
  align?: 'left' | 'right';
  sortValue?: (row: T) => string | number;
  cell: (row: T) => ReactNode;
}

export function DataTable<T>({
  rows,
  columns,
  getKey,
  selectedKey,
  onSelect,
  renderMobileCard,
  sortKey,
  sortDir = 'desc',
  onSort,
  caption,
}: {
  rows: T[];
  columns: Column<T>[];
  getKey: (row: T) => string;
  selectedKey?: string | null;
  onSelect?: (row: T) => void;
  renderMobileCard: (row: T, selected: boolean) => ReactNode;
  sortKey?: string;
  sortDir?: 'asc' | 'desc';
  onSort?: (key: string) => void;
  caption?: string;
}) {
  return (
    <>
      <div className="hidden overflow-x-auto rounded-17 bg-surface md:block">
        <table className="w-full border-collapse text-left">
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead>
            <tr className="border-b border-border text-13 font-medium text-muted-foreground">
              {columns.map((col) => {
                const sortable = !!col.sortValue && !!onSort;
                const active = sortKey === col.key;
                return (
                  <th
                    key={col.key}
                    scope="col"
                    className={cn('px-17 py-10 font-medium', col.align === 'right' && 'text-right')}
                  >
                    {sortable ? (
                      <button
                        type="button"
                        onClick={() => onSort(col.key)}
                        className={cn(
                          'inline-flex min-h-44 items-center gap-6 rounded-6 px-4 text-13 font-medium hover:text-foreground',
                          active && 'font-semibold text-foreground',
                        )}
                        aria-label={`Sort by ${col.header} (${active && sortDir === 'asc' ? 'ascending' : 'descending'})`}
                      >
                        {col.header}
                        <ArrowDownUpIcon aria-hidden="true" className="size-16" />
                      </button>
                    ) : (
                      <span className="inline-flex min-h-44 items-center">{col.header}</span>
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((row) => {
              const key = getKey(row);
              const selected = selectedKey === key;
              return (
                <tr
                  key={key}
                  onClick={onSelect ? () => onSelect(row) : undefined}
                  tabIndex={onSelect ? 0 : undefined}
                  onKeyDown={
                    onSelect
                      ? (e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            onSelect(row);
                          }
                        }
                      : undefined
                  }
                  aria-selected={onSelect ? selected : undefined}
                  className={cn(
                    'text-16 transition-colors',
                    onSelect && 'cursor-pointer hover:bg-surface-high focus-visible:bg-surface-high focus-visible:outline-none',
                    selected && 'bg-primary-soft/60 hover:bg-primary-soft',
                  )}
                >
                  {columns.map((col) => (
                    <td key={col.key} className={cn('px-17 py-17 align-middle', col.align === 'right' && 'text-right')}>
                      {col.cell(row)}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <ul className="flex flex-col gap-10 md:hidden">
        {rows.map((row) => {
          const key = getKey(row);
          const selected = selectedKey === key;
          if (!onSelect) {
            return (
              <li key={key} className="rounded-17 bg-surface p-17">
                {renderMobileCard(row, selected)}
              </li>
            );
          }
          return (
            <li key={key}>
              <button
                type="button"
                onClick={() => onSelect(row)}
                className={cn(
                  'w-full rounded-17 bg-surface p-17 text-left press-card hover:bg-surface-high',
                  selected && 'ring-2 ring-ring',
                )}
              >
                {renderMobileCard(row, selected)}
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}

// ---------------------------------------------------------------- Split detail layout

/**
 * Laptop: list on the left, details panel on the right when an item is open.
 * Phone (< lg): either the list, or the details as a full screen with Back.
 */
export function AdminSplitView({
  hasSelection,
  onClose,
  backLabel = 'Back to list',
  list,
  detail,
}: {
  hasSelection: boolean;
  onClose: () => void;
  backLabel?: string;
  list: ReactNode;
  detail: ReactNode;
}) {
  return (
    <div className={cn('grid gap-27', hasSelection && 'lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start')}>
      <div className={cn('min-w-0', hasSelection && 'hidden lg:block')}>{list}</div>
      {hasSelection && (
        <aside aria-label="Details" className="min-w-0 rounded-17 bg-surface p-17 lg:sticky lg:top-27 lg:p-27">
          <div className="mb-17 lg:hidden">
            <Button variant="secondary" size="sm" onClick={onClose}>
              <ArrowLeftIcon aria-hidden="true" />
              {backLabel}
            </Button>
          </div>
          {detail}
        </aside>
      )}
    </div>
  );
}

export function DetailField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-4">
      <dt className="text-13 text-muted-foreground">{label}</dt>
      <dd className="text-16 font-medium">{children}</dd>
    </div>
  );
}

