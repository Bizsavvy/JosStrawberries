import { useQuery } from '@tanstack/react-query';
import { api, unwrap } from '../../lib/api';
import { formatMoney } from '../../lib/format';
import { QueryState } from '../../components/QueryState';

// Placeholder that proves the data path works: typed client → mocks or API → screen.
// Replace it with the farmer search design.
const demoSearch = {
  lat: 9.8965,
  lng: 8.8583,
  quantityKg: 500,
  startDate: '2026-12-16',
  endDate: '2026-12-23',
};

export function FarmerHome() {
  const query = useQuery({
    queryKey: ['units', 'search', 'stationary', demoSearch],
    queryFn: () => unwrap(api.GET('/units/search/stationary', { params: { query: demoSearch } })),
  });

  return (
    <section>
      <h1 className="text-20 font-semibold">Cold rooms near Jos</h1>
      <p className="text-13 text-muted-foreground">500 kg, 16 to 23 December</p>
      <div className="mt-17">
        <QueryState query={query} isEmpty={(d) => d.data.length === 0} empty="No cold rooms found.">
          {(result) => (
            <ul className="divide-y divide-border">
              {result.data.map(({ unit, distanceKm, freeCapacityKg, total }) => (
                <li key={unit.id} className="py-10">
                  <p className="font-medium">{unit.name}</p>
                  <p className="text-13 text-muted-foreground">
                    {unit.ownerName} · {distanceKm} km · {freeCapacityKg.toLocaleString()} kg free
                  </p>
                  <p className="text-13">{formatMoney(total)}</p>
                </li>
              ))}
            </ul>
          )}
        </QueryState>
      </div>
    </section>
  );
}
