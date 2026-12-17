import { useState, type ComponentType } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import {
  BellRingIcon,
  CheckCheckIcon,
  ClipboardListIcon,
  CpuIcon,
  LayoutGridIcon,
  LogOutIcon,
  MenuIcon,
  SlidersHorizontalIcon,
  UsersIcon,
  WalletIcon,
} from 'lucide-react';
import { LogOutDialog, initials } from '@/components/account';
import { Wordmark } from '@/components/Wordmark';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Sheet, SheetBody, SheetContent, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { homeFor, isLoggedOut, meQuery } from '@/lib/session';
import type { User } from '@/lib/types';
import { cn } from '@/lib/utils';
import { adminPaths, adminQueries } from './adminShared';

type NavItem = {
  to: string;
  label: string;
  icon: ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' }>;
  end?: boolean;
  badgeKey?: 'approvals' | 'alerts';
};

const NAV_ITEMS: NavItem[] = [
  { to: adminPaths.overview, label: 'Overview', icon: LayoutGridIcon, end: true },
  { to: adminPaths.approvals, label: 'Approvals', icon: CheckCheckIcon, badgeKey: 'approvals' },
  { to: adminPaths.bookings, label: 'Bookings', icon: ClipboardListIcon },
  { to: adminPaths.money, label: 'Money', icon: WalletIcon },
  { to: adminPaths.devices, label: 'Devices', icon: CpuIcon },
  { to: adminPaths.alerts, label: 'Alerts', icon: BellRingIcon, badgeKey: 'alerts' },
  { to: adminPaths.users, label: 'Users', icon: UsersIcon },
  { to: adminPaths.settings, label: 'Settings', icon: SlidersHorizontalIcon },
];

/**
 * Guards all /admin routes. Redirects logged-out users to /login, and shows
 * the 403 state if a farmer or owner visits /admin.
 */
export function AdminGate() {
  const me = useQuery(meQuery());
  const location = useLocation();

  if (me.isPending) {
    return (
      <div aria-busy="true" aria-label="Loading" className="mx-auto flex max-w-[1208px] flex-col gap-17 p-17 lg:p-44">
        <Skeleton className="h-44 w-1/4 rounded-full" />
        <Skeleton className="h-116 w-full rounded-17" />
      </div>
    );
  }

  if (me.isError) {
    if (isLoggedOut(me.error)) {
      return <Navigate to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`} replace />;
    }
    return (
      <main role="alert" className="mx-auto flex max-w-[560px] flex-col items-start gap-10 p-17">
        <h1 className="text-20 font-semibold">We could not load your account</h1>
        <p className="text-16 text-muted-foreground">Check your internet connection and try again.</p>
        <Button onClick={() => me.refetch()}>Try again</Button>
      </main>
    );
  }

  if (me.data.user.role !== 'ADMIN') {
    return (
      <main className="mx-auto flex min-h-dvh max-w-[560px] flex-col items-start justify-center gap-17 p-17">
        <h1 className="text-26 font-bold">Not allowed</h1>
        <p className="text-16 text-muted-foreground">Only the admin team can see this page.</p>
        <div className="flex flex-wrap gap-10">
          <Button asChild>
            <Link to="/">Go to home page</Link>
          </Button>
          <Button asChild variant="secondary">
            <Link to={homeFor(me.data)}>Go to my dashboard</Link>
          </Button>
        </div>
      </main>
    );
  }

  return <AdminShell user={me.data.user} />;
}

function AdminShell({ user }: { user: User }) {
  const overview = useQuery(adminQueries.overview());
  const counts = {
    approvals: overview.data ? overview.data.owners.pendingReview + overview.data.units.pendingReview : 0,
    alerts: overview.data ? overview.data.openAlerts.warning + overview.data.openAlerts.critical : 0,
  };

  return (
    <div className="min-h-dvh bg-background lg:flex">
      {/* Laptop sidebar (1024px+) */}
      <aside
        aria-label="Admin navigation"
        className="hidden w-[256px] shrink-0 flex-col justify-between border-r border-border bg-background px-17 py-27 lg:sticky lg:top-0 lg:flex lg:h-dvh"
      >
        <div className="flex flex-col gap-27">
          <div className="flex items-center justify-between px-10">
            <Link to="/" aria-label="Jos Strawberries and Grains, home" className="inline-flex min-h-44 items-center gap-10">
              <Wordmark />
              <Badge variant="neutral">Admin</Badge>
            </Link>
          </div>
          <NavLinks counts={counts} />
        </div>

        <AdminFooter user={user} />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Phone/tablet header (< 1024px) */}
        <header className="flex h-72 items-center justify-between border-b border-border px-17 lg:hidden">
          <Link to="/admin" className="inline-flex min-h-44 items-center gap-10">
            <Wordmark />
            <Badge variant="neutral">Admin</Badge>
          </Link>
          <AdminPhoneMenu user={user} counts={counts} />
        </header>

        <main className="mx-auto w-full max-w-[1208px] flex-1 px-17 py-27 lg:px-44 lg:py-44">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function NavLinks({
  counts,
  onNavigate,
}: {
  counts: { approvals: number; alerts: number };
  onNavigate?: () => void;
}) {
  return (
    <nav aria-label="Admin sections">
      <ul className="flex flex-col gap-4">
        {NAV_ITEMS.map(({ to, label, icon: Icon, end, badgeKey }) => {
          const count = badgeKey ? counts[badgeKey] : 0;
          return (
            <li key={to}>
              <NavLink
                to={to}
                end={end}
                onClick={onNavigate}
                className={({ isActive }) =>
                  cn(
                    'flex min-h-44 items-center gap-10 rounded-10 px-10 text-16 transition-colors',
                    isActive
                      ? 'bg-field font-semibold text-foreground ring-1 ring-input'
                      : 'font-medium text-muted-foreground hover:bg-surface hover:text-foreground',
                  )
                }
              >
                <Icon aria-hidden="true" className="size-20 shrink-0" />
                <span className="flex-1">{label}</span>
                {count > 0 && (
                  <Badge variant={badgeKey === 'alerts' ? 'warning' : 'brand'}>{count}</Badge>
                )}
              </NavLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function AdminFooter({ user, onDone }: { user: User; onDone?: () => void }) {
  return (
    <div className="flex flex-col gap-10 border-t border-border pt-17">
      <div className="flex items-center gap-10 px-10">
        <span
          aria-hidden="true"
          className="flex size-44 shrink-0 items-center justify-center rounded-full bg-primary-soft text-16 font-semibold text-primary-strong"
        >
          {initials(user.fullName)}
        </span>
        <div className="min-w-0">
          <p className="truncate text-16 font-semibold">{user.fullName}</p>
          <p className="text-13 text-muted-foreground">Admin team</p>
        </div>
      </div>
      <LogOutDialog onDone={onDone}>
        <Button variant="ghost" className="w-full justify-start text-danger-strong hover:text-danger-strong">
          <LogOutIcon aria-hidden="true" />
          Log out
        </Button>
      </LogOutDialog>
    </div>
  );
}

function AdminPhoneMenu({ user, counts }: { user: User; counts: { approvals: number; alerts: number } }) {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Menu">
          <MenuIcon />
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="lg:hidden">
        <SheetHeader className="h-72 justify-center pt-0">
          <SheetTitle>Menu</SheetTitle>
        </SheetHeader>
        <SheetBody>
          <NavLinks counts={counts} onNavigate={() => setOpen(false)} />
        </SheetBody>
        <SheetFooter className="pb-[max(17px,env(safe-area-inset-bottom))]">
          <AdminFooter user={user} onDone={() => setOpen(false)} />
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

