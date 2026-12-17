import { useSearchParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { PhoneIcon, WalletIcon } from 'lucide-react';
import { StatusBadge } from '@/components/StatusBadge';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { Field, FieldLabel } from '@/components/ui/field';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDateTime, formatMoney } from '@/lib/format';
import { formatPhone } from '@/lib/phone';
import { payoutStatusLook } from '@/lib/status';
import { payoutFailures } from '@/mocks/data';
import type { Payout, PayoutStatus } from '@/lib/types';
import {
  AdminEmptyState,
  AdminErrorState,
  AdminPageHeader,
  AdminStat,
  DataTable,
  TableSkeleton,
  adminQueries,
  type Column,
} from './adminShared';

// Money (PRD A4): money held, paid to owners this month, commission this month, and payouts table.
export function AdminMoneyPage() {
  const [params, setParams] = useSearchParams();
  const status = (params.get('status') ?? '') as '' | PayoutStatus;

  const overview = useQuery(adminQueries.overview());
  const payouts = useQuery(adminQueries.payouts(status ? { status } : undefined));
  const owners = useQuery(adminQueries.owners());

  const phoneByBusiness = new Map(
    (owners.data?.data ?? []).map((o) => [o.profile.businessName, o.user.phone]),
  );

  const paidToOwnersThisMonth = overview.data
    ? {
        amount: Math.max(0, overview.data.money.grossThisMonth.amount - overview.data.money.commissionThisMonth.amount),
        currency: 'NGN' as const,
      }
    : undefined;

  const columns: Column<Payout>[] = [
    {
      key: 'owner',
      header: 'Owner',
      cell: (p) => {
        const phone = p.ownerName ? phoneByBusiness.get(p.ownerName) : undefined;
        const failureReason = p.status === 'FAILED' ? payoutFailures[p.bookingId] : undefined;
        return (
          <div className="flex flex-col gap-4">
            <span className="font-semibold">{p.ownerName ?? 'Owner'}</span>
            {p.status === 'FAILED' && (
              <div className="flex flex-col gap-4 text-13">
                {failureReason && <span className="text-danger-strong">{failureReason}</span>}
                {phone && (
                  <a
                    href={`tel:${phone}`}
                    className="inline-flex items-center gap-4 font-semibold text-primary-strong underline underline-offset-4"
                  >
                    <PhoneIcon aria-hidden="true" className="size-16" />
                    Call {formatPhone(phone)}
                  </a>
                )}
              </div>
            )}
          </div>
        );
      },
    },
    {
      key: 'code',
      header: 'Booking',
      cell: (p) => <span className="tabular-nums">{p.bookingCode}</span>,
    },
    {
      key: 'amount',
      header: 'Payout',
      align: 'right',
      cell: (p) => <span className="font-semibold tabular-nums">{formatMoney(p.amount)}</span>,
    },
    {
      key: 'commission',
      header: 'Commission',
      align: 'right',
      cell: (p) => <span className="tabular-nums">{formatMoney(p.commission)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      cell: (p) => <StatusBadge look={payoutStatusLook(p.status)} />,
    },
    {
      key: 'date',
      header: 'Paid',
      cell: (p) => (p.paidAt ? formatDateTime(p.paidAt) : '—'),
    },
  ];

  return (
    <div className="flex flex-col gap-27">
      <AdminPageHeader title="Money" description="Held payments, platform commission, and payouts to owners." />

      {overview.isPending ? (
        <div className="grid gap-10 sm:grid-cols-3">
          <Skeleton className="h-72 rounded-17" />
          <Skeleton className="h-72 rounded-17" />
          <Skeleton className="h-72 rounded-17" />
        </div>
      ) : overview.isError ? (
        <AdminErrorState title="Could not load totals" error={overview.error} onRetry={() => overview.refetch()} />
      ) : (
        <dl className="grid gap-10 sm:grid-cols-3">
          <AdminStat label="Money held now" value={formatMoney(overview.data.money.held)} />
          <AdminStat
            label="Paid to owners this month"
            value={paidToOwnersThisMonth ? formatMoney(paidToOwnersThisMonth) : '₦0'}
          />
          <AdminStat label="Commission this month" value={formatMoney(overview.data.money.commissionThisMonth)} />
        </dl>
      )}

      <section aria-labelledby="payouts-title" className="flex flex-col gap-17">
        <div className="flex flex-col gap-10 sm:flex-row sm:items-end sm:justify-between">
          <h2 id="payouts-title" className="text-20 font-semibold">
            Payouts
          </h2>
          <Field className="sm:w-[220px]">
            <FieldLabel htmlFor="payout-status">Status</FieldLabel>
            <NativeSelect
              id="payout-status"
              value={status}
              onChange={(e) => {
                const next = new URLSearchParams(params);
                if (e.target.value) next.set('status', e.target.value);
                else next.delete('status');
                setParams(next, { replace: true });
              }}
            >
              <NativeSelectOption value="">All payouts</NativeSelectOption>
              <NativeSelectOption value="FAILED">Failed</NativeSelectOption>
              <NativeSelectOption value="PENDING">Waiting</NativeSelectOption>
              <NativeSelectOption value="PAID">Paid</NativeSelectOption>
            </NativeSelect>
          </Field>
        </div>

        {payouts.isPending ? (
          <TableSkeleton />
        ) : payouts.isError ? (
          <AdminErrorState title="Could not load payouts" error={payouts.error} onRetry={() => payouts.refetch()} />
        ) : payouts.data.data.length === 0 ? (
          <AdminEmptyState
            icon={<WalletIcon />}
            title="No payouts here"
            description="Payouts start when a booking finishes."
          />
        ) : (
          <DataTable
            rows={payouts.data.data}
            columns={columns}
            getKey={(p) => p.id}
            caption="Payouts"
            renderMobileCard={(p) => {
              const phone = p.ownerName ? phoneByBusiness.get(p.ownerName) : undefined;
              const failureReason = p.status === 'FAILED' ? payoutFailures[p.bookingId] : undefined;
              return (
                <div className="flex flex-col gap-10">
                  <div className="flex items-start justify-between gap-10">
                    <div>
                      <p className="text-16 font-semibold">{p.ownerName ?? 'Owner'}</p>
                      <p className="text-13 text-muted-foreground tabular-nums">{p.bookingCode}</p>
                    </div>
                    <StatusBadge look={payoutStatusLook(p.status)} />
                  </div>
                  <div className="flex items-center justify-between text-16">
                    <span className="font-semibold tabular-nums">{formatMoney(p.amount)}</span>
                    <span className="text-13 text-muted-foreground tabular-nums">
                      Commission {formatMoney(p.commission)}
                    </span>
                  </div>
                  {p.status === 'FAILED' && (
                    <div className="flex flex-col gap-4 border-t border-border pt-10 text-13">
                      {failureReason && <p className="text-danger-strong">{failureReason}</p>}
                      {phone && (
                        <a
                          href={`tel:${phone}`}
                          className="inline-flex items-center gap-4 font-semibold text-primary-strong underline underline-offset-4"
                        >
                          <PhoneIcon aria-hidden="true" className="size-16" />
                          Call {formatPhone(phone)}
                        </a>
                      )}
                    </div>
                  )}
                </div>
              );
            }}
          />
        )}
      </section>
    </div>
  );
}

