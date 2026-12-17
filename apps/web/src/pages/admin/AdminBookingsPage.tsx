import { useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ClipboardListIcon, PhoneIcon } from 'lucide-react';
import { toast } from 'sonner';
import { StatusBadge } from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import { api, ApiError, unwrap } from '@/lib/api';
import { formatDateTime, formatDay, formatDayRange, formatKg, formatMoney } from '@/lib/format';
import { formatPhone } from '@/lib/phone';
import { bookingStatusLook } from '@/lib/status';
import type { Booking, BookingStatus } from '@/lib/types';
import {
  AdminEmptyState,
  AdminErrorState,
  AdminPageHeader,
  AdminSplitView,
  DataTable,
  DetailField,
  TableSkeleton,
  adminQueries,
  type Column,
} from './adminShared';

const STATUS_OPTIONS: { value: '' | BookingStatus; label: string }[] = [
  { value: '', label: 'All statuses' },
  { value: 'PENDING_PAYMENT', label: 'Waiting for payment' },
  { value: 'AWAITING_OWNER', label: 'Waiting for owner' },
  { value: 'CONFIRMED', label: 'Confirmed' },
  { value: 'IN_PROGRESS', label: 'In progress' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CANCELLED', label: 'Cancelled' },
  { value: 'REJECTED', label: 'Declined by owner' },
  { value: 'EXPIRED', label: 'Expired' },
];

function bookingWhen(b: Booking) {
  if (b.stationary) return formatDayRange(b.stationary.startDate, b.stationary.endDate);
  if (b.mobile) return formatDay(b.mobile.pickupAt.slice(0, 10));
  return formatDay(b.createdAt.slice(0, 10));
}

// Bookings (PRD A4, A8): filterable table/cards + detail panel with manual release/refund.
export function AdminBookingsPage() {
  const [params, setParams] = useSearchParams();
  const status = (params.get('status') ?? '') as '' | BookingStatus;
  const type = (params.get('type') ?? '') as '' | 'STATIONARY' | 'MOBILE';
  const from = params.get('from') ?? '';
  const to = params.get('to') ?? '';
  const q = params.get('q') ?? '';
  const selectedId = params.get('id');

  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const bookings = useQuery(
    adminQueries.bookings({
      ...(status ? { status } : {}),
      ...(type ? { type } : {}),
      ...(from ? { from } : {}),
      ...(to ? { to } : {}),
      ...(q.trim() ? { q: q.trim() } : {}),
    }),
  );

  function updateParam(patch: Record<string, string | null>) {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      if (!v) next.delete(k);
      else next.set(k, v);
    }
    setParams(next, { replace: true });
  }

  const rows = [...(bookings.data?.data ?? [])].sort((a, b) =>
    sortDir === 'asc' ? a.createdAt.localeCompare(b.createdAt) : b.createdAt.localeCompare(a.createdAt),
  );
  const selected = rows.find((b) => b.id === selectedId) ?? null;

  const columns: Column<Booking>[] = [
    {
      key: 'code',
      header: 'Code',
      cell: (b) => <span className="font-semibold tabular-nums">{b.code}</span>,
    },
    {
      key: 'farmer',
      header: 'Farmer',
      cell: (b) => (
        <div className="flex flex-col gap-4">
          <span>{b.farmer.fullName}</span>
          <span className="text-13 text-muted-foreground">{formatPhone(b.farmer.phone)}</span>
        </div>
      ),
    },
    {
      key: 'unit',
      header: 'Unit and owner',
      cell: (b) => (
        <div className="flex flex-col gap-4">
          <span>{b.unit.name}</span>
          <span className="text-13 text-muted-foreground">{b.unit.ownerName}</span>
        </div>
      ),
    },
    {
      key: 'dates',
      header: 'Dates',
      sortValue: (b) => b.createdAt,
      cell: (b) => bookingWhen(b),
    },
    {
      key: 'amount',
      header: 'Amount',
      align: 'right',
      cell: (b) => <span className="font-semibold tabular-nums">{formatMoney(b.price.total)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      cell: (b) => <StatusBadge look={bookingStatusLook(b.status, b.type)} />,
    },
  ];

  return (
    <div className="flex flex-col gap-27">
      <AdminPageHeader title="Bookings" description="Every cold room and vehicle booking across the platform." />

      <div className="grid gap-10 rounded-17 bg-surface p-17 sm:grid-cols-2 lg:grid-cols-5">
        <Field>
          <FieldLabel htmlFor="booking-search">Search</FieldLabel>
          <Input
            id="booking-search"
            value={q}
            onChange={(e) => updateParam({ q: e.target.value, id: null })}
            placeholder="Code or phone"
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="booking-status">Status</FieldLabel>
          <NativeSelect
            id="booking-status"
            value={status}
            onChange={(e) => updateParam({ status: e.target.value, id: null })}
          >
            {STATUS_OPTIONS.map((opt) => (
              <NativeSelectOption key={opt.value || 'all'} value={opt.value}>
                {opt.label}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <Field>
          <FieldLabel htmlFor="booking-type">Unit type</FieldLabel>
          <NativeSelect
            id="booking-type"
            value={type}
            onChange={(e) => updateParam({ type: e.target.value, id: null })}
          >
            <NativeSelectOption value="">All types</NativeSelectOption>
            <NativeSelectOption value="STATIONARY">Cold room</NativeSelectOption>
            <NativeSelectOption value="MOBILE">Vehicle</NativeSelectOption>
          </NativeSelect>
        </Field>
        <Field>
          <FieldLabel htmlFor="booking-from">From</FieldLabel>
          <Input
            id="booking-from"
            type="date"
            value={from}
            onChange={(e) => updateParam({ from: e.target.value, id: null })}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="booking-to">To</FieldLabel>
          <Input
            id="booking-to"
            type="date"
            value={to}
            onChange={(e) => updateParam({ to: e.target.value, id: null })}
          />
        </Field>
      </div>

      {bookings.isPending ? (
        <TableSkeleton />
      ) : bookings.isError ? (
        <AdminErrorState title="Could not load bookings" error={bookings.error} onRetry={() => bookings.refetch()} />
      ) : rows.length === 0 ? (
        <AdminEmptyState
          icon={<ClipboardListIcon />}
          title="No bookings match"
          description="Try clearing a filter or searching by another booking code or phone number."
          action={
            (status || type || from || to || q) && (
              <Button variant="secondary" onClick={() => setParams({}, { replace: true })}>
                Clear filters
              </Button>
            )
          }
        />
      ) : (
        <AdminSplitView
          hasSelection={!!selected}
          onClose={() => updateParam({ id: null })}
          backLabel="All bookings"
          list={
            <DataTable
              rows={rows}
              columns={columns}
              getKey={(b) => b.id}
              selectedKey={selected?.id}
              onSelect={(b) => updateParam({ id: b.id })}
              sortKey="dates"
              sortDir={sortDir}
              onSort={() => setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))}
              caption="Bookings"
              renderMobileCard={(b) => (
                <div className="flex flex-col gap-6">
                  <div className="flex items-start justify-between gap-10">
                    <div>
                      <p className="text-16 font-semibold">{b.code}</p>
                      <p className="text-13 text-muted-foreground">
                        {b.farmer.fullName} · {b.unit.name}
                      </p>
                    </div>
                    <StatusBadge look={bookingStatusLook(b.status, b.type)} />
                  </div>
                  <div className="flex items-center justify-between text-13 text-muted-foreground">
                    <span>{bookingWhen(b)}</span>
                    <span className="text-16 font-semibold text-foreground tabular-nums">
                      {formatMoney(b.price.total)}
                    </span>
                  </div>
                </div>
              )}
            />
          }
          detail={selected && <AdminBookingDetail booking={selected} />}
        />
      )}
    </div>
  );
}

function AdminBookingDetail({ booking: b }: { booking: Booking }) {
  const qc = useQueryClient();
  const [action, setAction] = useState<'release' | 'refund' | null>(null);

  const release = useMutation({
    mutationFn: (reason: string) =>
      unwrap(api.POST('/admin/bookings/{id}/release', { params: { path: { id: b.id } }, body: { reason } })),
    onSuccess: async () => {
      toast.success(`Payment released to ${b.unit.ownerName}.`);
      setAction(null);
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['admin', 'bookings'] }),
        qc.invalidateQueries({ queryKey: ['admin', 'payouts'] }),
        qc.invalidateQueries({ queryKey: ['admin', 'overview'] }),
      ]);
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Could not release payment.'),
  });

  const refund = useMutation({
    mutationFn: (reason: string) =>
      unwrap(api.POST('/admin/bookings/{id}/refund', { params: { path: { id: b.id } }, body: { reason } })),
    onSuccess: async () => {
      toast.success(`Refund started for ${b.farmer.fullName}.`);
      setAction(null);
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['admin', 'bookings'] }),
        qc.invalidateQueries({ queryKey: ['admin', 'overview'] }),
      ]);
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Could not refund booking.'),
  });

  const payoutAmount = b.price.ownerPayout ?? b.price.total;
  const canSettle = b.payment.status === 'HELD';

  return (
    <div className="flex flex-col gap-27">
      <div className="flex flex-col gap-10">
        <div className="flex items-start justify-between gap-10">
          <div>
            <h2 className="text-20 font-bold tabular-nums">{b.code}</h2>
            <p className="text-13 text-muted-foreground">
              {b.unit.name} · {b.unit.ownerName}
            </p>
          </div>
          <StatusBadge look={bookingStatusLook(b.status, b.type)} />
        </div>

        {canSettle && (
          <div className="flex flex-wrap gap-10 pt-6">
            <Button size="sm" onClick={() => setAction('release')}>
              Release to owner
            </Button>
            <Button size="sm" variant="destructive" onClick={() => setAction('refund')}>
              Refund farmer
            </Button>
          </div>
        )}
      </div>

      <dl className="flex flex-col gap-17 border-t border-border pt-17">
        <DetailField label="Farmer">
          <div className="flex flex-col gap-4">
            <span>{b.farmer.fullName}</span>
            <a
              href={`tel:${b.farmer.phone}`}
              className="inline-flex items-center gap-6 text-13 font-semibold text-primary-strong underline underline-offset-4"
            >
              <PhoneIcon aria-hidden="true" className="size-16" />
              {formatPhone(b.farmer.phone)}
            </a>
          </div>
        </DetailField>

        <DetailField label="Amount and produce">
          {formatKg(b.quantityKg)} · {b.produceTypeId}
        </DetailField>

        {b.stationary && (
          <DetailField label="Dates">
            {formatDayRange(b.stationary.startDate, b.stationary.endDate)} ({b.stationary.days} days)
          </DetailField>
        )}

        {b.mobile && (
          <>
            <DetailField label="Route">
              {b.mobile.pickup.address} to {b.mobile.dropoff.address} ({b.mobile.distanceKm} km)
            </DetailField>
            <DetailField label="Pickup">{formatDateTime(b.mobile.pickupAt)}</DetailField>
            {b.mobile.stage && <DetailField label="Trip stage">{b.mobile.stage.replaceAll('_', ' ')}</DetailField>}
          </>
        )}

        <DetailField label="Created">{formatDateTime(b.createdAt)}</DetailField>
        {b.stationary?.checkedInAt && <DetailField label="Checked in">{formatDateTime(b.stationary.checkedInAt)}</DetailField>}
        {b.stationary?.checkedOutAt && <DetailField label="Checked out">{formatDateTime(b.stationary.checkedOutAt)}</DetailField>}
        {b.cancelReason && <DetailField label="Reason">{b.cancelReason}</DetailField>}
      </dl>

      <div className="flex flex-col gap-10 border-t border-border pt-17">
        <h3 className="text-16 font-semibold">Payment and payout</h3>
        <dl className="flex flex-col gap-10 text-16">
          <div className="flex justify-between gap-10">
            <dt className="text-muted-foreground">Payment status</dt>
            <dd className="font-medium">{b.payment.status}</dd>
          </div>
          <div className="flex justify-between gap-10">
            <dt className="text-muted-foreground">Farmer paid</dt>
            <dd className="font-semibold tabular-nums">{formatMoney(b.price.total)}</dd>
          </div>
          {b.price.commission && (
            <div className="flex justify-between gap-10">
              <dt className="text-muted-foreground">Commission</dt>
              <dd className="tabular-nums">{formatMoney(b.price.commission)}</dd>
            </div>
          )}
          {b.price.ownerPayout && (
            <div className="flex justify-between gap-10">
              <dt className="text-muted-foreground">Owner payout</dt>
              <dd className="font-semibold tabular-nums">{formatMoney(b.price.ownerPayout)}</dd>
            </div>
          )}
        </dl>
      </div>

      <MoneyActionDialog
        mode={action}
        onClose={() => setAction(null)}
        title={
          action === 'release'
            ? `Release ${formatMoney(payoutAmount)} to ${b.unit.ownerName}?`
            : `Refund ${formatMoney(b.price.total)} to ${b.farmer.fullName}?`
        }
        isPending={release.isPending || refund.isPending}
        onConfirm={(reason) => {
          if (action === 'release') release.mutate(reason);
          else if (action === 'refund') refund.mutate(reason);
        }}
      />
    </div>
  );
}

function MoneyActionDialog({
  mode,
  onClose,
  title,
  isPending,
  onConfirm,
}: {
  mode: 'release' | 'refund' | null;
  onClose: () => void;
  title: string;
  isPending: boolean;
  onConfirm: (reason: string) => void;
}) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const clean = reason.trim();
    if (!clean) {
      setError('Enter a reason for the audit log.');
      return;
    }
    setError(null);
    onConfirm(clean);
  }

  return (
    <Dialog
      open={!!mode}
      onOpenChange={(open) => {
        if (!open) {
          setReason('');
          setError(null);
          onClose();
        }
      }}
    >
      <DialogContent>
        <form onSubmit={handleSubmit} noValidate className="contents">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>This cannot be undone.</DialogDescription>
          </DialogHeader>
          <Field data-invalid={!!error || undefined}>
            <FieldLabel htmlFor="dispute-reason">Reason</FieldLabel>
            <Textarea
              id="dispute-reason"
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                setError(null);
              }}
              placeholder="Note what was agreed in the dispute"
              aria-invalid={!!error || undefined}
            />
            <FieldError errors={[error ? { message: error } : undefined]} />
          </Field>
          <DialogFooter>
            <Button type="submit" variant={mode === 'refund' ? 'destructive' : 'default'} disabled={isPending}>
              {isPending && <Spinner />}
              {mode === 'release' ? 'Release to owner' : 'Refund farmer'}
            </Button>
            <DialogClose asChild>
              <Button type="button" variant="secondary">
                Cancel
              </Button>
            </DialogClose>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

