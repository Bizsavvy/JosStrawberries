import { Link, useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { ClockIcon } from 'lucide-react';
import { StatusBadge } from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { api, unwrap } from '@/lib/api';
import { formatKg, formatMoney } from '@/lib/format';
import { formatPhone } from '@/lib/phone';
import { ownerPaths } from '@/lib/session';
import { unitStatusLook } from '@/lib/status';
import type { Unit } from '@/lib/types';
import { useMe } from './OnboardingPage';

// Figma "Owner / 7 In review". Shown after an owner sends a unit for review.
export function InReviewPage() {
  const { id = '' } = useParams();
  const me = useMe();
  const units = useQuery({
    queryKey: ['owner', 'units'],
    queryFn: () => unwrap(api.GET('/owner/units', { params: { query: { limit: 100 } } })),
  });
  const unit = units.data?.data.find((u) => u.id === id);

  if (units.isPending) {
    return (
      <div aria-busy="true" aria-label="Loading" className="mx-auto flex max-w-[560px] flex-col gap-17 p-17 pt-44">
        <Skeleton className="size-72 rounded-full" />
        <Skeleton className="h-32 w-2/3 rounded-6" />
        <Skeleton className="h-116 w-full rounded-17" />
      </div>
    );
  }
  if (!unit) {
    return (
      <main className="mx-auto flex max-w-[560px] flex-col items-start gap-10 p-17 pt-44">
        <h1 className="text-20 font-semibold">We could not find this unit</h1>
        <p className="text-16 text-muted-foreground">It may have been removed. Your dashboard lists all your units.</p>
        <Button asChild>
          <Link to={ownerPaths.home}>Go to my dashboard</Link>
        </Button>
      </main>
    );
  }

  const area = place(unit);
  const steps = [
    { title: 'We check your details', body: `An admin looks at your business and ${unit.name}.` },
    { title: 'You get an SMS', body: `We text ${formatPhone(me.user.phone)} when ${unit.name} is live.` },
    {
      title: 'Farmers can book it',
      body: `${unit.name} shows in search for farmers${area ? ` near ${area}` : ''}.`,
    },
  ];

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[560px] flex-col gap-27 px-17 pt-44 pb-27">
      <span className="flex size-72 items-center justify-center rounded-full bg-primary-soft">
        <ClockIcon aria-hidden="true" className="size-33 text-primary-strong" />
      </span>
      <div className="flex flex-col gap-6">
        <h1 className="text-26 font-bold">{unit.name} is in review</h1>
        <p className="text-16 text-muted-foreground">We check every business and unit before farmers can find them.</p>
      </div>

      <section aria-label="Your unit" className="flex flex-col gap-10 rounded-17 bg-surface p-17">
        <div className="flex items-center justify-between gap-10">
          <h2 className="text-20 font-semibold">{unit.name}</h2>
          <StatusBadge look={unitStatusLook(unit.status)} />
        </div>
        <p className="text-13 text-muted-foreground">{summary(unit)}</p>
      </section>

      <section aria-labelledby="next" className="flex flex-col gap-10">
        <h2 id="next" className="text-20 font-semibold">
          What happens next
        </h2>
        <ol className="flex flex-col">
          {steps.map((s, i) => (
            <li key={s.title} className="relative flex gap-17 pb-27 last:pb-0">
              {i < steps.length - 1 && (
                <span aria-hidden="true" className="absolute top-44 bottom-6 left-[21px] w-2 rounded-full bg-surface-highest" />
              )}
              <span className="flex size-44 shrink-0 items-center justify-center rounded-full bg-primary-soft text-16 font-semibold text-primary-strong">
                {i + 1}
              </span>
              <div className="flex flex-col gap-4 pt-10">
                <h3 className="text-16 font-semibold">{s.title}</h3>
                <p className="text-16 text-muted-foreground">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <div className="mt-auto flex flex-col gap-10">
        <Button asChild size="lg">
          <Link to={ownerPaths.home}>Go to my dashboard</Link>
        </Button>
        <Button asChild size="lg" variant="secondary">
          <Link to={ownerPaths.newUnit}>Add another unit</Link>
        </Button>
      </div>
    </main>
  );
}

function place(unit: Unit) {
  const l = unit.stationary?.location ?? unit.mobile?.baseLocation;
  return l?.lga ?? l?.state;
}

function summary(unit: Unit) {
  if (unit.stationary) {
    const { pricePerKgPerDay, location } = unit.stationary;
    return `${formatKg(unit.capacityKg)} · ${formatMoney(pricePerKgPerDay)} per kg a day · ${location.address}`;
  }
  if (unit.mobile) {
    const { pricePerKm, baseLocation } = unit.mobile;
    return `Carries ${formatKg(unit.capacityKg)} · ${formatMoney(pricePerKm)} per km · ${baseLocation.address}`;
  }
  return formatKg(unit.capacityKg);
}
