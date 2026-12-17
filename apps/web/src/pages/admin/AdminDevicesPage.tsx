import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckIcon, CopyIcon, CpuIcon, LinkIcon, PlusIcon, UnlinkIcon } from 'lucide-react';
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
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { api, ApiError, unwrap } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import { deviceOnlineLook } from '@/lib/status';
import type { Device, DeviceCreated } from '@/lib/types';
import {
  AdminEmptyState,
  AdminErrorState,
  AdminPageHeader,
  DataTable,
  TableSkeleton,
  adminQueries,
  type Column,
} from './adminShared';

function readingSummary(d: Device) {
  if (!d.latestReading) return 'No readings yet';
  return `${d.latestReading.temperatureC.toFixed(1)} °C · ${d.latestReading.humidityPct}%`;
}

// Devices (PRD A3, A5, DD-036): offline first, register with one-time credentials, link/unlink.
export function AdminDevicesPage() {
  const devices = useQuery(adminQueries.devices());
  const [registerOpen, setRegisterOpen] = useState(false);
  const [linkingDevice, setLinkingDevice] = useState<Device | null>(null);
  const [unlinkingDevice, setUnlinkingDevice] = useState<Device | null>(null);

  const columns: Column<Device>[] = [
    {
      key: 'serial',
      header: 'Serial',
      cell: (d) => <span className="font-semibold tabular-nums">{d.serial}</span>,
    },
    {
      key: 'unit',
      header: 'Unit',
      cell: (d) => d.unitName ?? <span className="text-muted-foreground">Not linked</span>,
    },
    {
      key: 'status',
      header: 'Status',
      cell: (d) => <StatusBadge look={deviceOnlineLook(d.online)} />,
    },
    {
      key: 'reading',
      header: 'Latest reading',
      cell: (d) => (
        <div className="flex flex-col gap-4">
          <span className="tabular-nums">{readingSummary(d)}</span>
          {d.lastSeenAt && <span className="text-13 text-muted-foreground">{formatDateTime(d.lastSeenAt)}</span>}
        </div>
      ),
    },
    {
      key: 'action',
      header: 'Action',
      align: 'right',
      cell: (d) =>
        d.unitId ? (
          <Button variant="secondary" size="sm" onClick={() => setUnlinkingDevice(d)}>
            <UnlinkIcon aria-hidden="true" />
            Unlink
          </Button>
        ) : (
          <Button size="sm" onClick={() => setLinkingDevice(d)}>
            <LinkIcon aria-hidden="true" />
            Link to unit
          </Button>
        ),
    },
  ];

  return (
    <div className="flex flex-col gap-27">
      <AdminPageHeader
        title="Devices"
        description="Register hardware sensors and link each one to an approved unit."
        action={
          <Button onClick={() => setRegisterOpen(true)}>
            <PlusIcon aria-hidden="true" />
            Register device
          </Button>
        }
      />

      {devices.isPending ? (
        <TableSkeleton />
      ) : devices.isError ? (
        <AdminErrorState title="Could not load devices" error={devices.error} onRetry={() => devices.refetch()} />
      ) : devices.data.data.length === 0 ? (
        <AdminEmptyState
          icon={<CpuIcon />}
          title="No devices registered"
          description="Register a hardware unit by its serial number to get its connection details."
          action={<Button onClick={() => setRegisterOpen(true)}>Register device</Button>}
        />
      ) : (
        <DataTable
          rows={devices.data.data}
          columns={columns}
          getKey={(d) => d.id}
          caption="Hardware devices"
          renderMobileCard={(d) => (
            <div className="flex flex-col gap-10">
              <div className="flex items-start justify-between gap-10">
                <div>
                  <p className="text-16 font-semibold tabular-nums">{d.serial}</p>
                  <p className="text-13 text-muted-foreground">{d.unitName ?? 'Not linked to a unit'}</p>
                </div>
                <StatusBadge look={deviceOnlineLook(d.online)} />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-10 text-13 text-muted-foreground">
                <div>
                  <p className="text-16 font-medium text-foreground tabular-nums">{readingSummary(d)}</p>
                  {d.lastSeenAt && <p>{formatDateTime(d.lastSeenAt)}</p>}
                </div>
                {d.unitId ? (
                  <Button variant="secondary" size="sm" onClick={() => setUnlinkingDevice(d)}>
                    <UnlinkIcon aria-hidden="true" />
                    Unlink
                  </Button>
                ) : (
                  <Button size="sm" onClick={() => setLinkingDevice(d)}>
                    <LinkIcon aria-hidden="true" />
                    Link to unit
                  </Button>
                )}
              </div>
            </div>
          )}
        />
      )}

      <RegisterDeviceDialog open={registerOpen} onOpenChange={setRegisterOpen} />
      <LinkDeviceDialog device={linkingDevice} onClose={() => setLinkingDevice(null)} />
      <UnlinkDeviceDialog device={unlinkingDevice} onClose={() => setUnlinkingDevice(null)} />
    </div>
  );
}

// ---------------------------------------------------------------- Register + one-time credentials (DD-036)

function RegisterDeviceDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const qc = useQueryClient();
  const [serial, setSerial] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<DeviceCreated | null>(null);

  const register = useMutation({
    mutationFn: (value: string) => unwrap(api.POST('/admin/devices', { body: { serial: value } })),
    onSuccess: async (res) => {
      setCreated(res);
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['admin', 'devices'] }),
        qc.invalidateQueries({ queryKey: ['admin', 'overview'] }),
      ]);
    },
    onError: (err) => {
      setError(err instanceof ApiError ? err.message : 'Could not register this device.');
    },
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const clean = serial.trim().toUpperCase();
    if (clean.length < 3) {
      setError('Enter the serial number printed on the device.');
      return;
    }
    setError(null);
    register.mutate(clean);
  }

  function resetAndClose() {
    setSerial('');
    setError(null);
    setCreated(null);
    onOpenChange(false);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && created) return;
        if (!next) resetAndClose();
        else onOpenChange(true);
      }}
    >
      <DialogContent
        onEscapeKeyDown={(e) => {
          if (created) e.preventDefault();
        }}
        onPointerDownOutside={(e) => {
          if (created) e.preventDefault();
        }}
      >
        {created ? (
          <>
            <DialogHeader>
              <DialogTitle>Device {created.device.serial} registered</DialogTitle>
              <DialogDescription>Copy these now. You cannot see them again.</DialogDescription>
            </DialogHeader>
            <Alert variant="warning">
              <AlertTitle>Save these broker details</AlertTitle>
              <AlertDescription>Give them to the hardware team before closing this window.</AlertDescription>
            </Alert>
            <div className="flex flex-col gap-10">
              <CredentialRow label="Username" value={created.mqtt.username} />
              <CredentialRow label="Password" value={created.mqtt.password} />
              <CredentialRow label="Readings topic" value={created.mqtt.readingsTopic} />
              <CredentialRow label="Status topic" value={created.mqtt.statusTopic} />
            </div>
            <DialogFooter>
              <Button onClick={resetAndClose}>I saved them</Button>
            </DialogFooter>
          </>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="contents">
            <DialogHeader>
              <DialogTitle>Register device</DialogTitle>
              <DialogDescription>Enter the serial number on the hardware box.</DialogDescription>
            </DialogHeader>
            <Field data-invalid={!!error || undefined}>
              <FieldLabel htmlFor="device-serial">Serial number</FieldLabel>
              <Input
                id="device-serial"
                value={serial}
                onChange={(e) => {
                  setSerial(e.target.value);
                  setError(null);
                }}
                placeholder="e.g. SG-DEV-005"
                aria-invalid={!!error || undefined}
              />
              <FieldDescription>Each serial number can only be registered once.</FieldDescription>
              <FieldError errors={[error ? { message: error } : undefined]} />
            </Field>
            <DialogFooter>
              <Button type="submit" disabled={register.isPending}>
                {register.isPending && <Spinner />}
                Register device
              </Button>
              <DialogClose asChild>
                <Button type="button" variant="secondary">
                  Cancel
                </Button>
              </DialogClose>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

function CredentialRow({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast.success(`${label} copied`);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error('Copy failed. Select and copy it manually.');
    }
  }

  return (
    <div className="flex items-center justify-between gap-10 rounded-10 bg-surface p-10">
      <div className="min-w-0">
        <p className="text-13 text-muted-foreground">{label}</p>
        <p className="truncate font-mono text-13 font-semibold">{value}</p>
      </div>
      <Button type="button" variant="secondary" size="sm" onClick={copy} aria-label={`Copy ${label}`}>
        {copied ? <CheckIcon aria-hidden="true" /> : <CopyIcon aria-hidden="true" />}
        {copied ? 'Copied' : 'Copy'}
      </Button>
    </div>
  );
}

// ---------------------------------------------------------------- Link & unlink

function LinkDeviceDialog({ device, onClose }: { device: Device | null; onClose: () => void }) {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const units = useQuery({ ...adminQueries.units({ status: 'ACTIVE' }), enabled: !!device });

  const link = useMutation({
    mutationFn: (unitId: string) =>
      unwrap(api.POST('/admin/devices/{id}/link', { params: { path: { id: device!.id } }, body: { unitId } })),
    onSuccess: async (updated) => {
      toast.success(`${updated.serial} linked to ${updated.unitName}.`);
      setSearch('');
      await qc.invalidateQueries({ queryKey: ['admin', 'devices'] });
      onClose();
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Could not link device.'),
  });

  const q = search.trim().toLowerCase();
  const available = (units.data?.data ?? []).filter(
    (u) =>
      !u.deviceId &&
      (!q || u.name.toLowerCase().includes(q) || u.ownerName.toLowerCase().includes(q)),
  );

  return (
    <Dialog
      open={!!device}
      onOpenChange={(open) => {
        if (!open) {
          setSearch('');
          onClose();
        }
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Link {device?.serial} to a unit</DialogTitle>
          <DialogDescription>Choose an approved unit that does not have a device yet.</DialogDescription>
        </DialogHeader>
        <Field>
          <FieldLabel htmlFor="link-unit-search">Search units</FieldLabel>
          <Input
            id="link-unit-search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Unit or owner name"
          />
        </Field>
        <div className="max-h-[260px] overflow-y-auto rounded-10 bg-surface">
          {units.isPending ? (
            <p className="p-17 text-13 text-muted-foreground">Loading approved units…</p>
          ) : available.length === 0 ? (
            <p className="p-17 text-13 text-muted-foreground">No free approved units match.</p>
          ) : (
            <ul className="divide-y divide-border">
              {available.map((u) => (
                <li key={u.id}>
                  <button
                    type="button"
                    disabled={link.isPending}
                    onClick={() => link.mutate(u.id)}
                    className="flex min-h-44 w-full items-center justify-between gap-10 px-17 py-10 text-left hover:bg-surface-high"
                  >
                    <div>
                      <p className="text-16 font-semibold">{u.name}</p>
                      <p className="text-13 text-muted-foreground">{u.ownerName}</p>
                    </div>
                    <span className="text-13 font-semibold text-primary-strong">Link</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="secondary">Cancel</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function UnlinkDeviceDialog({ device, onClose }: { device: Device | null; onClose: () => void }) {
  const qc = useQueryClient();

  const unlink = useMutation({
    mutationFn: () => unwrap(api.POST('/admin/devices/{id}/unlink', { params: { path: { id: device!.id } } })),
    onSuccess: async () => {
      toast.success(`${device?.serial} unlinked.`);
      await qc.invalidateQueries({ queryKey: ['admin', 'devices'] });
      onClose();
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Could not unlink device.'),
  });

  return (
    <Dialog open={!!device} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Unlink this device from {device?.unitName ?? 'this unit'}?</DialogTitle>
          <DialogDescription>Readings stop showing until you link it again.</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="destructive" disabled={unlink.isPending} onClick={() => unlink.mutate()}>
            {unlink.isPending && <Spinner />}
            Unlink device
          </Button>
          <DialogClose asChild>
            <Button variant="secondary">Cancel</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

