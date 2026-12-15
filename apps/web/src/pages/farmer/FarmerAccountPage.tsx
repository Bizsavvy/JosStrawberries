import { useState } from 'react';
import { Link, Navigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { CircleHelpIcon, MailIcon, PhoneIcon, UserRoundIcon } from 'lucide-react';
import { AccountGroup, AccountHeader, AccountRow, EditDetailsSheet, LogOutGroup } from '@/components/account';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { formatPhone } from '@/lib/phone';
import { isLoggedOut, meQuery, ownerPaths } from '@/lib/session';
import type { User } from '@/lib/types';
import { FarmerPage } from './FarmerLayout';

const ACCOUNT = '/farmer/account';

/** The farmer's Account tab. Open to everyone: logged-out farmers get log-in and sign-up here. */
export function FarmerAccountPage() {
  const me = useQuery(meQuery());

  if (me.data?.user.role === 'OWNER') return <Navigate to={ownerPaths.account} replace />;
  if (me.data?.user.role === 'ADMIN') return <Navigate to="/admin" replace />;

  return (
    <FarmerPage withTabBar>
      <h1 className="text-26 font-bold">Account</h1>
      {me.isPending ? (
        <div aria-busy="true" aria-label="Loading your account" className="flex flex-col gap-27">
          <div className="flex items-center gap-17">
            <Skeleton className="size-60 rounded-full" />
            <Skeleton className="h-44 flex-1 rounded-6" />
          </div>
          <Skeleton className="h-116 w-full rounded-17" />
        </div>
      ) : me.isError ? (
        isLoggedOut(me.error) ? (
          <LoggedOut />
        ) : (
          <div role="alert" className="flex flex-col items-start gap-10">
            <p className="text-16">We could not load your account. Check your internet connection and try again.</p>
            <Button variant="secondary" onClick={() => me.refetch()}>
              Try again
            </Button>
          </div>
        )
      ) : (
        <FarmerAccount user={me.data.user} />
      )}
    </FarmerPage>
  );
}

function FarmerAccount({ user }: { user: User }) {
  const [editing, setEditing] = useState(false);
  return (
    <>
      <AccountHeader user={user} />
      <AccountGroup title="Your details">
        <AccountRow icon={UserRoundIcon} label="Name" value={user.fullName} onClick={() => setEditing(true)} />
        <AccountRow icon={PhoneIcon} label="Phone" value={formatPhone(user.phone)} />
        <AccountRow icon={MailIcon} label="Email" value={user.email ?? 'Add an email'} onClick={() => setEditing(true)} />
      </AccountGroup>
      <HelpGroup />
      <LogOutGroup />
      <EditDetailsSheet user={user} open={editing} onOpenChange={setEditing} />
    </>
  );
}

function LoggedOut() {
  const next = `?next=${encodeURIComponent(ACCOUNT)}`;
  return (
    <>
      <div className="flex flex-col gap-17 rounded-17 bg-surface p-17">
        <p className="text-16">Log in to see your bookings and details.</p>
        <div className="flex flex-col gap-10 sm:flex-row">
          <Button asChild size="lg">
            <Link to={`/login${next}`}>Log in</Link>
          </Button>
          <Button asChild size="lg" variant="secondary">
            <Link to={`/sign-up${next}`}>Create an account</Link>
          </Button>
        </div>
      </div>
      <HelpGroup />
    </>
  );
}

export function HelpGroup() {
  return (
    <AccountGroup title="Help">
      <AccountRow icon={CircleHelpIcon} label="How it works" to="/#how-it-works" />
    </AccountGroup>
  );
}
