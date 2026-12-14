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
      <h1 className="text-xl font-semibold">My units</h1>
      <div className="mt-4">
        <QueryState query={query} isEmpty={(d) => d.data.length === 0} empty="No units yet.">
          {(result) => (
            <ul className="divide-y divide-gray-200">
              {result.data.map((unit) => (
                <li key={unit.id} className="py-3">
                  <p className="font-medium">{unit.name}</p>
                  <p className="text-sm text-gray-600">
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
