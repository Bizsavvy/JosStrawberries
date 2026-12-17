import { useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PhoneIcon, ShieldAlertIcon, UsersIcon } from 'lucide-react';
import { toast } from 'sonner';
import { StatusBadge } from '@/components/StatusBadge';
import { Badge } from '@/components/ui/badge';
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
import { Spinner } from '@/components/ui/spinner';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { api, ApiError, unwrap } from '@/lib/api';
import { formatDay } from '@/lib/format';
import { formatPhone } from '@/lib/phone';
import { approvalStatusLook } from '@/lib/status';
import type { AdminOwner, User } from '@/lib/types';
import {
  AdminEmptyState,
  AdminErrorState,
  AdminPageHeader,
  DataTable,
  TableSkeleton,
  adminQueries,
  type Column,
} from './adminShared';

type UserTab = 'farmers' | 'owners';

// Users (PRD A7, P1): Farmers and Owners tabs, search by name or phone, suspend with reason.
export function AdminUsersPage() {
  const [params, setParams] = useSearchParams();
  const tab: UserTab = params.get('tab') === 'owners' ? 'owners' : 'farmers';
  const q = params.get('q') ?? '';
  const [suspending, setSuspending] = useState<{ id: string; name: string; isOwner: boolean } | null>(null);

  function updateParam(patch: Record<string, string | null>) {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      if (!v) next.delete(k);
      else next.set(k, v);
    }
    setParams(next, { replace: true });
  }

  return (
    <div className="flex flex-col gap-27">
      <AdminPageHeader title="Users" description="Farmers and cold storage owners on the platform." />

      <div className="flex flex-col gap-17 sm:flex-row sm:items-end sm:justify-between">
        <Tabs value={tab} onValueChange={(v) => updateParam({ tab: v })}>
          <TabsList variant="line">
            <TabsTrigger value="farmers">Farmers</TabsTrigger>
            <TabsTrigger value="owners">Owners</TabsTrigger>
          </TabsList>
        </Tabs>

        <Field className="sm:w-[280px]">
          <FieldLabel htmlFor="users-search">Search by name or phone</FieldLabel>
          <Input
            id="users-search"
            value={q}
            onChange={(e) => updateParam({ q: e.target.value })}
            placeholder="Name or phone number"
          />
        </Field>
      </div>

      {tab === 'farmers' ? (
        <FarmersList q={q} onSuspend={(u) => setSuspending({ id: u.id, name: u.fullName, isOwner: false })} />
      ) : (
        <OwnersList q={q} onSuspend={(o) => setSuspending({ id: o.user.id, name: o.profile.businessName, isOwner: true })} />
      )}

      <SuspendDialog target={suspending} onClose={() => setSuspending(null)} />
    </div>
  );
}

function FarmersList({ q, onSuspend }: { q: string; onSuspend: (u: User) => void }) {
  const farmers = useQuery(adminQueries.farmers(q.trim() || undefined));

  if (farmers.isPending) return <TableSkeleton />;
  if (farmers.isError) {
    return <AdminErrorState title="Could not load farmers" error={farmers.error} onRetry={() => farmers.refetch()} />;
  }
  if (farmers.data.data.length === 0) {
    return (
      <AdminEmptyState
        icon={<UsersIcon />}
        title="No farmers found"
        description={q ? 'Try a different name or phone number.' : 'Farmers show here after they create an account.'}
      />
    );
  }

  const columns: Column<User>[] = [
    { key: 'name', header: 'Name', cell: (u) => <span className="font-semibold">{u.fullName}</span> },
    {
      key: 'phone',
      header: 'Phone',
      cell: (u) => (
        <a href={`tel:${u.phone}`} className="inline-flex items-center gap-4 text-primary-strong underline underline-offset-4">
          <PhoneIcon aria-hidden="true" className="size-16" />
          {formatPhone(u.phone)}
        </a>
      ),
    },
    { key: 'joined', header: 'Joined', cell: (u) => formatDay(u.createdAt.slice(0, 10)) },
    {
      key: 'status',
      header: 'Status',
      cell: (u) =>
        u.suspended ? (
          <Badge variant="danger">
            <ShieldAlertIcon aria-hidden="true" />
            Suspended
          </Badge>
        ) : (
          <Badge variant={u.phoneVerified ? 'success' : 'warning'}>
            {u.phoneVerified ? 'Verified' : 'Unverified'}
          </Badge>
        ),
    },
    {
      key: 'action',
      header: 'Action',
      align: 'right',
      cell: (u) =>
        !u.suspended && (
          <Button variant="secondary" size="sm" onClick={() => onSuspend(u)}>
            Suspend
          </Button>
        ),
    },
  ];

  return (
    <DataTable
      rows={farmers.data.data}
      columns={columns}
      getKey={(u) => u.id}
      caption="Farmers"
      renderMobileCard={(u) => (
        <div className="flex flex-col gap-10">
          <div className="flex items-start justify-between gap-10">
            <div>
              <p className="text-16 font-semibold">{u.fullName}</p>
              <p className="text-13 text-muted-foreground">{formatPhone(u.phone)}</p>
            </div>
            {u.suspended ? <Badge variant="danger">Suspended</Badge> : <Badge variant="success">Active</Badge>}
          </div>
          {!u.suspended && (
            <Button variant="secondary" size="sm" onClick={() => onSuspend(u)} className="self-start">
              Suspend
            </Button>
          )}
        </div>
      )}
    />
  );
}

function OwnersList({ q, onSuspend }: { q: string; onSuspend: (o: AdminOwner) => void }) {
  const owners = useQuery(adminQueries.owners(q.trim() ? { q: q.trim() } : undefined));

  if (owners.isPending) return <TableSkeleton />;
  if (owners.isError) {
    return <AdminErrorState title="Could not load owners" error={owners.error} onRetry={() => owners.refetch()} />;
  }
  if (owners.data.data.length === 0) {
    return (
      <AdminEmptyState
        icon={<UsersIcon />}
        title="No owners found"
        description={q ? 'Try a different business name or phone number.' : 'Owners show here after they sign up.'}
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
      key: 'phone',
      header: 'Phone',
      cell: (o) => (
        <a href={`tel:${o.user.phone}`} className="inline-flex items-center gap-4 text-primary-strong underline underline-offset-4">
          <PhoneIcon aria-hidden="true" className="size-16" />
          {formatPhone(o.user.phone)}
        </a>
      ),
    },
    { key: 'units', header: 'Units', cell: (o) => <span className="tabular-nums">{o.unitCount}</span> },
    { key: 'status', header: 'Status', cell: (o) => <StatusBadge look={approvalStatusLook(o.profile.approvalStatus)} /> },
    {
      key: 'action',
      header: 'Action',
      align: 'right',
      cell: (o) =>
        o.profile.approvalStatus !== 'SUSPENDED' && !o.user.suspended && (
          <Button variant="secondary" size="sm" onClick={() => onSuspend(o)}>
            Suspend
          </Button>
        ),
    },
  ];

  return (
    <DataTable
      rows={owners.data.data}
      columns={columns}
      getKey={(o) => o.user.id}
      caption="Owners"
      renderMobileCard={(o) => (
        <div className="flex flex-col gap-10">
          <div className="flex items-start justify-between gap-10">
            <div>
              <p className="text-16 font-semibold">{o.profile.businessName}</p>
              <p className="text-13 text-muted-foreground">
                {o.user.fullName} · {formatPhone(o.user.phone)}
              </p>
            </div>
            <StatusBadge look={approvalStatusLook(o.profile.approvalStatus)} />
          </div>
          {o.profile.approvalStatus !== 'SUSPENDED' && !o.user.suspended && (
            <Button variant="secondary" size="sm" onClick={() => onSuspend(o)} className="self-start">
              Suspend
            </Button>
          )}
        </div>
      )}
    />
  );
}

function SuspendDialog({
  target,
  onClose,
}: {
  target: { id: string; name: string; isOwner: boolean } | null;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  const suspend = useMutation({
    mutationFn: (text: string) =>
      unwrap(api.POST('/admin/users/{id}/suspend', { params: { path: { id: target!.id } }, body: { reason: text } })),
    onSuccess: async () => {
      toast.success(`${target?.name} suspended.`);
      setReason('');
      setError(null);
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['admin', 'farmers'] }),
        qc.invalidateQueries({ queryKey: ['admin', 'owners'] }),
        qc.invalidateQueries({ queryKey: ['admin', 'overview'] }),
      ]);
      onClose();
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Could not suspend user.'),
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const clean = reason.trim();
    if (!clean) {
      setError('Enter a reason for suspending this account.');
      return;
    }
    setError(null);
    suspend.mutate(clean);
  }

  return (
    <Dialog
      open={!!target}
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
            <DialogTitle>Suspend {target?.name}?</DialogTitle>
            <DialogDescription>
              {target?.isOwner
                ? 'Their units stop showing to farmers. Active bookings continue.'
                : 'They will not be able to make new bookings.'}
            </DialogDescription>
          </DialogHeader>
          <Field data-invalid={!!error || undefined}>
            <FieldLabel htmlFor="suspend-reason">Reason</FieldLabel>
            <Textarea
              id="suspend-reason"
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                setError(null);
              }}
              placeholder="Explain why this account is suspended"
              aria-invalid={!!error || undefined}
            />
            <FieldError errors={[error ? { message: error } : undefined]} />
          </Field>
          <DialogFooter>
            <Button type="submit" variant="destructive" disabled={suspend.isPending}>
              {suspend.isPending && <Spinner />}
              Suspend account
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

