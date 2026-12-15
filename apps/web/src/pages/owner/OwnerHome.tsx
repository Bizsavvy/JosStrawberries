import { Link, Navigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { api, unwrap } from '../../lib/api';
import { ownerNextPath, ownerPaths } from '../../lib/session';
import { QueryState } from '../../components/QueryState';
import { useMe } from './onboarding/OnboardingPage';

// Placeholder. Replace it with the owner dashboard design.
// Owners who have not finished onboarding go back to their next step.
export function OwnerHome() {
  const me = useMe();
  const next = ownerNextPath(me);
  if (next !== ownerPaths.home) return <Navigate to={next} replace />;
  return <UnitList />;
}

function UnitList() {
  const query = useQuery({
    queryKey: ['owner', 'units'],
    queryFn: () => unwrap(api.GET('/owner/units')),
  });

  return (
    <section>
      <div className="flex items-center justify-between gap-10">
        <h1 className="text-20 font-semibold">My units</h1>
        <Button asChild variant="secondary">
          <Link to={ownerPaths.newUnit}>Add a unit</Link>
        </Button>
      </div>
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
