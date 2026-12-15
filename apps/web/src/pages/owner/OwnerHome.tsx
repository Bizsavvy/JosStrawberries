import { useQuery } from '@tanstack/react-query';
import { api, unwrap } from '../../lib/api';
import { QueryState } from '../../components/QueryState';

// Placeholder. Replace it with the owner dashboard design.
export function OwnerHome() {
  const query = useQuery({
    queryKey: ['owner', 'units'],
    queryFn: () => unwrap(api.GET('/owner/units')),
  });

  return (
    <section>
      <h1 className="text-20 font-semibold">My units</h1>
      <div className="mt-17">
        <QueryState query={query} isEmpty={(d) => d.data.length === 0} empty="No units yet.">
          {(result) => (
            <ul className="divide-y divide-border">
              {result.data.map((unit) => (
                <li key={unit.id} className="py-10">
                  <p className="font-medium">{unit.name}</p>
                  <p className="text-13 text-muted-foreground">
                    {unit.type === 'STATIONARY' ? 'Cold room' : 'Mobile unit'} · {unit.status} ·{' '}
                    {unit.capacityKg.toLocaleString()} kg
                  </p>
                </li>
              ))}
            </ul>
          )}
        </QueryState>
      </div>
    </section>
  );
}
