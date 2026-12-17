import { Link, useSearchParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BellRingIcon, CheckIcon } from 'lucide-react';
import { toast } from 'sonner';
import { RevealList } from '@/components/motion';
import { StatusBadge } from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { api, ApiError, unwrap } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import { alertSeverityLook } from '@/lib/status';
import {
  AdminEmptyState,
  AdminErrorState,
  AdminPageHeader,
  TableSkeleton,
  adminPaths,
  adminQueries,
} from './adminShared';

// Alerts (PRD A5): Open / Closed tabs, severity sorted (critical then warning).
export function AdminAlertsPage() {
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'closed' ? 'closed' : 'open';
  const qc = useQueryClient();

  const alerts = useQuery(adminQueries.alerts({ open: tab === 'open' }));

  const ack = useMutation({
    mutationFn: (id: string) => unwrap(api.POST('/alerts/{id}/acknowledge', { params: { path: { id } } })),
    onSuccess: async () => {
      toast.success('Alert marked as seen.');
      await qc.invalidateQueries({ queryKey: ['admin', 'alerts'] });
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Could not update alert.'),
  });

  return (
    <div className="flex flex-col gap-27">
      <AdminPageHeader title="Alerts" description="Temperature, air quality, and offline device warnings." />

      <Tabs
        value={tab}
        onValueChange={(v) => setParams(v === 'closed' ? { tab: 'closed' } : {}, { replace: true })}
      >
        <TabsList variant="line">
          <TabsTrigger value="open">Open</TabsTrigger>
          <TabsTrigger value="closed">Closed</TabsTrigger>
        </TabsList>
      </Tabs>

      {alerts.isPending ? (
        <TableSkeleton rows={3} />
      ) : alerts.isError ? (
        <AdminErrorState title="Could not load alerts" error={alerts.error} onRetry={() => alerts.refetch()} />
      ) : alerts.data.data.length === 0 ? (
        <AdminEmptyState
          icon={<BellRingIcon />}
          title={tab === 'open' ? 'No open alerts' : 'No closed alerts'}
          description={
            tab === 'open'
              ? 'All connected units are inside safe ranges.'
              : 'Resolved alerts appear here once readings return to normal.'
          }
        />
      ) : (
        <RevealList className="flex flex-col gap-10">
          {alerts.data.data.map((a) => (
            <li
              key={a.id}
              className="flex flex-col gap-10 rounded-17 bg-surface p-17 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex flex-col gap-6">
                <div className="flex flex-wrap items-center gap-10">
                  <StatusBadge look={alertSeverityLook(a.severity)} />
                  <Link
                    to={`${adminPaths.approvals}?kind=units&status=APPROVED&id=${a.unitId}`}
                    className="text-16 font-semibold text-primary-strong underline underline-offset-4"
                  >
                    {a.unitName}
                  </Link>
                </div>
                <p className="text-16">{a.message}</p>
                <p className="text-13 text-muted-foreground">
                  Started {formatDateTime(a.createdAt)}
                  {a.resolvedAt && ` · Resolved ${formatDateTime(a.resolvedAt)}`}
                  {!a.resolvedAt && a.acknowledgedAt && ` · Seen ${formatDateTime(a.acknowledgedAt)}`}
                </p>
              </div>

              {tab === 'open' && !a.acknowledgedAt && (
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={ack.isPending}
                  onClick={() => ack.mutate(a.id)}
                  className="shrink-0 self-start sm:self-center"
                >
                  <CheckIcon aria-hidden="true" />
                  Mark seen
                </Button>
              )}
            </li>
          ))}
        </RevealList>
      )}
    </div>
  );
}

