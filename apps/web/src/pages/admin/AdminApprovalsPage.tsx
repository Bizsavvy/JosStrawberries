import { useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCheckIcon, ImageIcon, MapPinIcon, PhoneIcon, SnowflakeIcon, TruckIcon } from 'lucide-react';
import { toast } from 'sonner';
import { StatusBadge } from '@/components/StatusBadge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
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
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { Spinner } from '@/components/ui/spinner';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { api, ApiError, unwrap } from '@/lib/api';
import { formatDateTime, formatDay, formatKg, formatMoney } from '@/lib/format';
import { formatPhone } from '@/lib/phone';
import { approvalStatusLook, unitStatusLook } from '@/lib/status';
import type { AdminOwner, ApprovalStatus, Unit, UnitStatus } from '@/lib/types';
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

type Kind = 'owners' | 'units';
type ReviewTab = 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED';

const kindLabel: Record<Kind, string> = { owners: 'Owners', units: 'Units' };
const unitTypeWords: Record<'STATIONARY' | 'MOBILE' | 'BOTH', string> = {
  STATIONARY: 'Cold rooms',
  MOBILE: 'Refrigerated vehicles',
  BOTH: 'Cold rooms and vehicles',
};

function toUnitStatus(tab: ReviewTab): UnitStatus {
  if (tab === 'APPROVED') return 'ACTIVE';
  return tab;
}

// Approvals (PRD A2, DD-035): Owners & Units, To review / Approved / Not approved.
export function AdminApprovalsPage() {
  const [params, setParams] = useSearchParams();
  const kind: Kind = params.get('kind') === 'units' ? 'units' : 'owners';
  const rawStatus = params.get('status');
  const statusTab: ReviewTab =
    rawStatus === 'APPROVED' || rawStatus === 'REJECTED' ? rawStatus : 'PENDING_REVIEW';
  const selectedId = params.get('id');

  function updateParams(patch: Record<string, string | null>) {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      if (v === null) next.delete(k);
      else next.set(k, v);
    }
    setParams(next, { replace: true });
  }

  return (
    <div className="flex flex-col gap-27">
      <AdminPageHeader
        title="Approvals"
        description="Review new owners and units before farmers can book them."
      />

      <div className="flex flex-col gap-17">
        <Tabs
          value={kind}
          onValueChange={(v) => updateParams({ kind: v, id: null })}
        >
          <TabsList variant="segment" className="sm:max-w-[320px]">
            <TabsTrigger value="owners">{kindLabel.owners}</TabsTrigger>
            <TabsTrigger value="units">{kindLabel.units}</TabsTrigger>
          </TabsList>
        </Tabs>

        <Tabs
          value={statusTab}
          onValueChange={(v) => updateParams({ status: v, id: null })}
        >
          <TabsList variant="line">
            <TabsTrigger value="PENDING_REVIEW">To review</TabsTrigger>
            <TabsTrigger value="APPROVED">Approved</TabsTrigger>
            <TabsTrigger value="REJECTED">Not approved</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {kind === 'owners' ? (
        <OwnersReview
          status={statusTab}
          selectedId={selectedId}
          onSelect={(id) => updateParams({ id })}
          onOpenUnit={(unitId, unitStatus) =>
            updateParams({
              kind: 'units',
              status: unitStatus === 'ACTIVE' ? 'APPROVED' : unitStatus === 'REJECTED' ? 'REJECTED' : 'PENDING_REVIEW',
              id: unitId,
            })
          }
        />
      ) : (
        <UnitsReview
          status={statusTab}
          selectedId={selectedId}
          onSelect={(id) => updateParams({ id })}
          onOpenOwner={(ownerId, ownerStatus) =>
            updateParams({
              kind: 'owners',
              status: ownerStatus === 'APPROVED' || ownerStatus === 'REJECTED' ? ownerStatus : 'PENDING_REVIEW',
              id: ownerId,
            })
          }
        />
      )}
    </div>
  );
}

// ---------------------------------------------------------------- Owners

function OwnersReview({
  status,
  selectedId,
  onSelect,
  onOpenUnit,
}: {
  status: ReviewTab;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onOpenUnit: (unitId: string, status: UnitStatus) => void;
}) {
  const owners = useQuery(adminQueries.owners({ approvalStatus: status as ApprovalStatus }));

  if (owners.isPending) return <TableSkeleton />;
  if (owners.isError) {
    return <AdminErrorState title="Could not load owners" error={owners.error} onRetry={() => owners.refetch()} />;
  }

  const list = owners.data.data;
  const selected = list.find((o) => o.user.id === selectedId) ?? null;

  if (list.length === 0) {
    return (
      <AdminEmptyState
        icon={<CheckCheckIcon />}
        title={
          status === 'PENDING_REVIEW'
            ? 'No owners to review'
            : status === 'APPROVED'
              ? 'No approved owners yet'
              : 'No unapproved owners'
        }
        description={
          status === 'PENDING_REVIEW'
            ? 'New owners show here once they finish adding their business details.'
            : status === 'APPROVED'
              ? 'Approved owners appear here once you review them.'
              : 'Owners you do not approve show here with the reason.'
        }
      />
    );
  }

  const columns: Column<AdminOwner>[] = [
    {
      key: 'name',
      header: 'Business',
      cell: (o) => (
        <div className="flex flex-col gap-4">
          <span className="font-semibold">{o.profile.businessName}</span>
          <span className="text-13 text-muted-foreground">{o.user.fullName}</span>
        </div>
      ),
    },
    {
      key: 'place',
      header: 'Place',
      cell: (o) => `${o.profile.location.lga ? `${o.profile.location.lga}, ` : ''}${o.profile.location.state}`,
    },
    {
      key: 'has',
      header: 'What they have',
      cell: (o) => unitTypeWords[o.profile.unitTypes],
    },
    {
      key: 'applied',
      header: 'Applied',
      cell: (o) => formatDay(o.user.createdAt.slice(0, 10)),
    },
    {
      key: 'status',
      header: 'Status',
      cell: (o) => <StatusBadge look={approvalStatusLook(o.profile.approvalStatus)} />,
    },
  ];

  return (
    <AdminSplitView
      hasSelection={!!selected}
      onClose={() => onSelect(null)}
      backLabel="All owners"
      list={
        <DataTable
          rows={list}
          columns={columns}
          getKey={(o) => o.user.id}
          selectedKey={selected?.user.id}
          onSelect={(o) => onSelect(o.user.id)}
          caption="Owners"
          renderMobileCard={(o) => (
            <div className="flex flex-col gap-6">
              <div className="flex items-start justify-between gap-10">
                <div>
                  <p className="text-16 font-semibold">{o.profile.businessName}</p>
                  <p className="text-13 text-muted-foreground">{o.user.fullName}</p>
                </div>
                <StatusBadge look={approvalStatusLook(o.profile.approvalStatus)} />
              </div>
              <p className="text-13 text-muted-foreground">
                {unitTypeWords[o.profile.unitTypes]} · {o.profile.location.state} · {formatDay(o.user.createdAt.slice(0, 10))}
              </p>
            </div>
          )}
        />
      }
      detail={selected && <OwnerDetail owner={selected} onDone={() => onSelect(null)} onOpenUnit={onOpenUnit} />}
    />
  );
}

function OwnerDetail({
  owner,
  onDone,
  onOpenUnit,
}: {
  owner: AdminOwner;
  onDone: () => void;
  onOpenUnit: (unitId: string, status: UnitStatus) => void;
}) {
  const qc = useQueryClient();
  const [rejectOpen, setRejectOpen] = useState(false);
  const ownerUnits = useQuery(adminQueries.units({ ownerId: owner.user.id }));

  const approve = useMutation({
    mutationFn: () => unwrap(api.POST('/admin/owners/{id}/approve', { params: { path: { id: owner.user.id } } })),
    onSuccess: async () => {
      toast.success(`${owner.profile.businessName} approved.`);
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['admin', 'owners'] }),
        qc.invalidateQueries({ queryKey: ['admin', 'overview'] }),
      ]);
      onDone();
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Could not approve owner.'),
  });

  const reject = useMutation({
    mutationFn: (reason: string) =>
      unwrap(api.POST('/admin/owners/{id}/reject', { params: { path: { id: owner.user.id } }, body: { reason } })),
    onSuccess: async () => {
      toast.success(`${owner.profile.businessName} marked not approved.`);
      setRejectOpen(false);
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['admin', 'owners'] }),
        qc.invalidateQueries({ queryKey: ['admin', 'overview'] }),
      ]);
      onDone();
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Could not update owner.'),
  });

  const { user, profile } = owner;
  const canReview = profile.approvalStatus === 'PENDING_REVIEW' || profile.approvalStatus === 'REJECTED';

  return (
    <div className="flex flex-col gap-27">
      <div className="flex flex-col gap-10">
        <div className="flex items-start justify-between gap-10">
          <div>
            <h2 className="text-20 font-bold">{profile.businessName}</h2>
            <p className="text-13 text-muted-foreground">{user.fullName}</p>
          </div>
          <StatusBadge look={approvalStatusLook(profile.approvalStatus)} />
        </div>

        {canReview && (
          <div className="flex flex-wrap gap-10 pt-6">
            <Button disabled={approve.isPending} onClick={() => approve.mutate()}>
              {approve.isPending && <Spinner />}
              Approve
            </Button>
            <Button variant="secondary" onClick={() => setRejectOpen(true)}>
              Not approve
            </Button>
          </div>
        )}
      </div>

      {profile.approvalStatus === 'REJECTED' && profile.rejectionReason && (
        <Alert variant="danger">
          <AlertTitle>Reason sent to owner</AlertTitle>
          <AlertDescription>{profile.rejectionReason}</AlertDescription>
        </Alert>
      )}

      <dl className="flex flex-col gap-17 border-t border-border pt-17">
        <DetailField label="Phone">
          <a
            href={`tel:${user.phone}`}
            className="inline-flex items-center gap-6 text-primary-strong underline underline-offset-4"
          >
            <PhoneIcon aria-hidden="true" className="size-16" />
            {formatPhone(user.phone)}
          </a>
        </DetailField>
        <DetailField label="Address">
          <div className="flex flex-col gap-4">
            <span>{profile.location.address}</span>
            <span className="text-13 text-muted-foreground">
              {profile.location.lga ? `${profile.location.lga}, ` : ''}
              {profile.location.state}
            </span>
            <a
              href={`https://maps.google.com/?q=${profile.location.lat},${profile.location.lng}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-4 text-13 font-semibold text-primary-strong underline underline-offset-4"
            >
              <MapPinIcon aria-hidden="true" className="size-16" />
              Open on map
            </a>
          </div>
        </DetailField>
        <DetailField label="What they have">{unitTypeWords[profile.unitTypes]}</DetailField>
        <DetailField label="Applied">{formatDateTime(user.createdAt)}</DetailField>
        <DetailField label="Payout account">
          {profile.payoutAccount ? (
            <div className="flex flex-col gap-4">
              <span>{profile.payoutAccount.bankName}</span>
              <span className="text-13 text-muted-foreground">
                {profile.payoutAccount.accountName} · •••• {profile.payoutAccount.accountNumberLast4}
              </span>
            </div>
          ) : (
            <span className="text-muted-foreground">Not added yet</span>
          )}
        </DetailField>
      </dl>

      <div className="flex flex-col gap-10 border-t border-border pt-17">
        <h3 className="text-16 font-semibold">Units ({ownerUnits.data?.data.length ?? owner.unitCount})</h3>
        {ownerUnits.isPending ? (
          <p className="text-13 text-muted-foreground">Loading units…</p>
        ) : ownerUnits.data?.data.length ? (
          <ul className="flex flex-col divide-y divide-border overflow-hidden rounded-10 bg-field">
            {ownerUnits.data.data.map((u) => (
              <li key={u.id}>
                <button
                  type="button"
                  onClick={() => onOpenUnit(u.id, u.status)}
                  className="flex min-h-44 w-full items-center justify-between gap-10 px-10 py-10 text-left hover:bg-surface-high"
                >
                  <span className="text-16 font-medium">{u.name}</span>
                  <StatusBadge look={unitStatusLook(u.status)} />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-13 text-muted-foreground">No units added yet.</p>
        )}
      </div>

      <RejectDialog
        open={rejectOpen}
        onOpenChange={setRejectOpen}
        title="Not approve this owner?"
        isPending={reject.isPending}
        onSubmit={(reason) => reject.mutate(reason)}
      />
    </div>
  );
}

// ---------------------------------------------------------------- Units

function UnitsReview({
  status,
  selectedId,
  onSelect,
  onOpenOwner,
}: {
  status: ReviewTab;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onOpenOwner: (ownerId: string, status: ApprovalStatus) => void;
}) {
  const unitStatus = toUnitStatus(status);
  const units = useQuery(adminQueries.units({ status: unitStatus }));
  const owners = useQuery(adminQueries.owners());

  if (units.isPending) return <TableSkeleton />;
  if (units.isError) {
    return <AdminErrorState title="Could not load units" error={units.error} onRetry={() => units.refetch()} />;
  }

  const list = units.data.data;
  const selected = list.find((u) => u.id === selectedId) ?? null;

  if (list.length === 0) {
    return (
      <AdminEmptyState
        icon={<CheckCheckIcon />}
        title={
          status === 'PENDING_REVIEW'
            ? 'No units to review'
            : status === 'APPROVED'
              ? 'No approved units yet'
              : 'No unapproved units'
        }
        description={
          status === 'PENDING_REVIEW'
            ? 'New units show here after an owner adds them.'
            : status === 'APPROVED'
              ? 'Approved units appear here and can be booked by farmers.'
              : 'Units you do not approve show here with the reason.'
        }
      />
    );
  }

  const columns: Column<Unit>[] = [
    {
      key: 'name',
      header: 'Unit',
      cell: (u) => (
        <div className="flex items-center gap-10">
          {u.type === 'STATIONARY' ? (
            <SnowflakeIcon aria-hidden="true" className="size-16 shrink-0 text-muted-foreground" />
          ) : (
            <TruckIcon aria-hidden="true" className="size-16 shrink-0 text-muted-foreground" />
          )}
          <div className="flex flex-col gap-4">
            <span className="font-semibold">{u.name}</span>
            <span className="text-13 text-muted-foreground">{u.ownerName}</span>
          </div>
        </div>
      ),
    },
    {
      key: 'place',
      header: 'Place',
      cell: (u) =>
        u.stationary
          ? `${u.stationary.location.lga ? `${u.stationary.location.lga}, ` : ''}${u.stationary.location.state}`
          : u.mobile?.serviceStates.join(', ') ?? '—',
    },
    {
      key: 'capacity',
      header: 'Capacity',
      cell: (u) => <span className="tabular-nums">{formatKg(u.capacityKg)}</span>,
    },
    {
      key: 'applied',
      header: 'Added',
      cell: (u) => formatDay(u.createdAt.slice(0, 10)),
    },
    {
      key: 'status',
      header: 'Status',
      cell: (u) => <StatusBadge look={unitStatusLook(u.status)} />,
    },
  ];

  const ownerForSelected = selected
    ? owners.data?.data.find((o) => o.user.id === selected.ownerId)
    : undefined;

  return (
    <AdminSplitView
      hasSelection={!!selected}
      onClose={() => onSelect(null)}
      backLabel="All units"
      list={
        <DataTable
          rows={list}
          columns={columns}
          getKey={(u) => u.id}
          selectedKey={selected?.id}
          onSelect={(u) => onSelect(u.id)}
          caption="Units"
          renderMobileCard={(u) => (
            <div className="flex flex-col gap-6">
              <div className="flex items-start justify-between gap-10">
                <div>
                  <p className="text-16 font-semibold">{u.name}</p>
                  <p className="text-13 text-muted-foreground">{u.ownerName}</p>
                </div>
                <StatusBadge look={unitStatusLook(u.status)} />
              </div>
              <p className="text-13 text-muted-foreground">
                {u.type === 'STATIONARY' ? 'Cold room' : 'Vehicle'} · {formatKg(u.capacityKg)} · {formatDay(u.createdAt.slice(0, 10))}
              </p>
            </div>
          )}
        />
      }
      detail={
        selected && (
          <UnitDetail
            unit={selected}
            owner={ownerForSelected}
            onDone={() => onSelect(null)}
            onOpenOwner={onOpenOwner}
          />
        )
      }
    />
  );
}

function UnitDetail({
  unit,
  owner,
  onDone,
  onOpenOwner,
}: {
  unit: Unit;
  owner?: AdminOwner;
  onDone: () => void;
  onOpenOwner: (ownerId: string, status: ApprovalStatus) => void;
}) {
  const qc = useQueryClient();
  const [rejectOpen, setRejectOpen] = useState(false);

  const approve = useMutation({
    mutationFn: () => unwrap(api.POST('/admin/units/{id}/approve', { params: { path: { id: unit.id } } })),
    onSuccess: async () => {
      toast.success(`${unit.name} approved.`);
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['admin', 'units'] }),
        qc.invalidateQueries({ queryKey: ['admin', 'overview'] }),
      ]);
      onDone();
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Could not approve unit.'),
  });

  const reject = useMutation({
    mutationFn: (reason: string) =>
      unwrap(api.POST('/admin/units/{id}/reject', { params: { path: { id: unit.id } }, body: { reason } })),
    onSuccess: async () => {
      toast.success(`${unit.name} marked not approved.`);
      setRejectOpen(false);
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['admin', 'units'] }),
        qc.invalidateQueries({ queryKey: ['admin', 'overview'] }),
      ]);
      onDone();
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Could not update unit.'),
  });

  const ownerPending = owner ? owner.profile.approvalStatus !== 'APPROVED' : false;
  const canReview = unit.status === 'PENDING_REVIEW' || unit.status === 'REJECTED';

  return (
    <div className="flex flex-col gap-27">
      <div className="flex flex-col gap-10">
        <div className="flex items-start justify-between gap-10">
          <div>
            <h2 className="text-20 font-bold">{unit.name}</h2>
            {owner ? (
              <button
                type="button"
                onClick={() => onOpenOwner(owner.user.id, owner.profile.approvalStatus)}
                className="text-13 font-semibold text-primary-strong underline underline-offset-4"
              >
                {unit.ownerName}
              </button>
            ) : (
              <p className="text-13 text-muted-foreground">{unit.ownerName}</p>
            )}
          </div>
          <StatusBadge look={unitStatusLook(unit.status)} />
        </div>

        {canReview && (
          <div className="flex flex-col gap-10 pt-6">
            {ownerPending && (
              <Alert variant="warning">
                <AlertTitle>Owner is still in review</AlertTitle>
                <AlertDescription>
                  Approve {unit.ownerName} first before approving this unit.
                </AlertDescription>
              </Alert>
            )}
            <div className="flex flex-wrap gap-10">
              <Button disabled={approve.isPending || ownerPending} onClick={() => approve.mutate()}>
                {approve.isPending && <Spinner />}
                Approve
              </Button>
              <Button variant="secondary" onClick={() => setRejectOpen(true)}>
                Not approve
              </Button>
            </div>
          </div>
        )}
      </div>

      {unit.status === 'REJECTED' && unit.rejectionReason && (
        <Alert variant="danger">
          <AlertTitle>Reason sent to owner</AlertTitle>
          <AlertDescription>{unit.rejectionReason}</AlertDescription>
        </Alert>
      )}

      {unit.photos.length > 0 ? (
        <div className="grid grid-cols-2 gap-10">
          {unit.photos.map((src, idx) => (
            <img
              key={idx}
              src={src}
              alt={`${unit.name} photo ${idx + 1}`}
              loading="lazy"
              className="aspect-[4/3] w-full rounded-10 bg-surface-high object-cover"
            />
          ))}
        </div>
      ) : (
        <div className="flex aspect-[4/3] items-center justify-center rounded-10 bg-surface-high text-muted-foreground">
          <ImageIcon aria-hidden="true" className="size-27" />
        </div>
      )}

      <dl className="flex flex-col gap-17 border-t border-border pt-17">
        <DetailField label="Type">{unit.type === 'STATIONARY' ? 'Cold room' : 'Refrigerated vehicle'}</DetailField>
        <DetailField label="Capacity">{formatKg(unit.capacityKg)}</DetailField>
        <DetailField label="Produce accepted">{unit.produceTypeIds.join(', ')}</DetailField>

        {unit.stationary && (
          <>
            <DetailField label="Location">
              {unit.stationary.location.address}, {unit.stationary.location.state}
            </DetailField>
            <DetailField label="Price">
              <div className="flex flex-col gap-4">
                <span>{formatMoney(unit.stationary.pricePerKgPerDay)} / kg / day</span>
                <span className="text-13 text-muted-foreground">
                  500 kg for 7 days costs a farmer{' '}
                  {formatMoney({ amount: unit.stationary.pricePerKgPerDay.amount * 500 * 7, currency: 'NGN' })}.
                </span>
              </div>
            </DetailField>
          </>
        )}

        {unit.mobile && (
          <>
            <DetailField label="Vehicle and plate">
              {unit.mobile.vehicleType} · {unit.mobile.plateNumber}
            </DetailField>
            <DetailField label="Service area">{unit.mobile.serviceStates.join(', ')}</DetailField>
            <DetailField label="Price">
              <div className="flex flex-col gap-4">
                <span>
                  {formatMoney(unit.mobile.baseFee)} base + {formatMoney(unit.mobile.pricePerKm)} / km
                </span>
                <span className="text-13 text-muted-foreground">
                  A 100 km trip costs a farmer{' '}
                  {formatMoney({
                    amount: unit.mobile.baseFee.amount + unit.mobile.pricePerKm.amount * 100,
                    currency: 'NGN',
                  })}
                  .
                </span>
              </div>
            </DetailField>
          </>
        )}
      </dl>

      <RejectDialog
        open={rejectOpen}
        onOpenChange={setRejectOpen}
        title="Not approve this unit?"
        isPending={reject.isPending}
        onSubmit={(reason) => reject.mutate(reason)}
      />
    </div>
  );
}

// ---------------------------------------------------------------- Reject reason dialog

function RejectDialog({
  open,
  onOpenChange,
  title,
  isPending,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  isPending: boolean;
  onSubmit: (reason: string) => void;
}) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const clean = reason.trim();
    if (!clean) {
      setError('Enter a reason so the owner knows what to fix.');
      return;
    }
    setError(null);
    onSubmit(clean);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          setReason('');
          setError(null);
        }
        onOpenChange(next);
      }}
    >
      <DialogContent>
        <form onSubmit={handleSubmit} noValidate className="contents">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>The owner sees this reason.</DialogDescription>
          </DialogHeader>
          <Field data-invalid={!!error || undefined}>
            <FieldLabel htmlFor="reject-reason">Reason</FieldLabel>
            <Textarea
              id="reject-reason"
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                setError(null);
              }}
              placeholder="Explain what needs to change"
              aria-invalid={!!error || undefined}
            />
            <FieldDescription>This message goes to the owner in the app and by SMS.</FieldDescription>
            <FieldError errors={[error ? { message: error } : undefined]} />
          </Field>
          <DialogFooter>
            <Button type="submit" variant="destructive" disabled={isPending}>
              {isPending && <Spinner />}
              Not approve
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

