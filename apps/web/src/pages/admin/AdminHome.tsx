import { useQuery } from '@tanstack/react-query';
import { api, unwrap } from '../../lib/api';
import { formatMoney } from '../../lib/format';
import { QueryState } from '../../components/QueryState';

// Placeholder. Replace it with the admin overview design.
export function AdminHome() {
  const query = useQuery({
    queryKey: ['admin', 'overview'],
    queryFn: () => unwrap(api.GET('/admin/overview')),
  });

  return (
    <section>
      <h1 className="text-20 font-semibold">Overview</h1>
      <div className="mt-17">
        <QueryState query={query}>
          {(o) => (
            <dl className="grid grid-cols-2 gap-10 text-13">
              <dt className="text-muted-foreground">Cold rooms</dt>
              <dd>{o.units.stationary}</dd>
              <dt className="text-muted-foreground">Mobile units</dt>
              <dd>{o.units.mobile}</dd>
              <dt className="text-muted-foreground">Units to review</dt>
              <dd>{o.units.pendingReview}</dd>
              <dt className="text-muted-foreground">Farmers</dt>
              <dd>{o.farmers}</dd>
              <dt className="text-muted-foreground">Active bookings</dt>
              <dd>{o.bookings.active}</dd>
              <dt className="text-muted-foreground">Money held</dt>
              <dd>{formatMoney(o.money.held)}</dd>
              <dt className="text-muted-foreground">Devices offline</dt>
              <dd>{o.devices.offline}</dd>
              <dt className="text-muted-foreground">Open warnings</dt>
              <dd>{o.openAlerts.warning}</dd>
            </dl>
          )}
        </QueryState>
      </div>
    </section>
  );
}
