import { useRef, useState, type MouseEvent } from 'react';
import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { MenuIcon } from 'lucide-react';
import { LogOutDialog } from '@/components/account';
import { Wordmark } from '@/components/Wordmark';
import { Button } from '@/components/ui/button';
import { Sheet, SheetBody, SheetContent, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { getRefreshToken } from '@/lib/auth';
import { homeFor, meQuery, ownerPaths } from '@/lib/session';
import type { MeResponse } from '@/lib/types';

const HOW_IT_WORKS = 'how-it-works';

const paths = {
  ownerSignUp: '/owner/sign-up',
  logIn: '/login',
  signUp: '/sign-up',
  farmerBookings: '/farmer/bookings',
  farmerAccount: '/farmer/account',
};

/** The button that takes a logged-in person back into the app. */
function homeLink(me: MeResponse) {
  switch (me.user.role) {
    case 'FARMER':
      return { label: 'Your bookings', to: paths.farmerBookings, account: paths.farmerAccount };
    case 'OWNER':
      return { label: 'Your business', to: homeFor(me), account: ownerPaths.account };
    default:
      return { label: 'Admin', to: '/admin', account: null };
  }
}

/**
 * Landing page header. Wide screens show the links inline. Phones keep the
 * main button (Log in, or the way back into the app) and put the rest in a
 * menu that opens from the right.
 */
export function LandingHeader() {
  // Ask who is logged in only when this phone holds a session. Visitors cause no request.
  const me = useQuery({ ...meQuery(), enabled: !!getRefreshToken() });
  const home = me.data ? homeLink(me.data) : null;

  return (
    <header>
      <div className="mx-auto flex h-72 w-full max-w-[1208px] items-center justify-between gap-17 px-17 lg:px-44">
        <Link to="/" aria-label="Jos Strawberries and Grains, home" className="inline-flex min-h-44 items-center">
          <Wordmark />
        </Link>
        <nav aria-label="Main" className="flex items-center gap-6">
          <a
            href={`#${HOW_IT_WORKS}`}
            className="hidden min-h-44 items-center px-10 text-13 font-medium hover:text-primary-strong lg:inline-flex"
          >
            How it works
          </a>
          {!home && (
            <Link
              to={paths.ownerSignUp}
              className="hidden min-h-44 items-center px-10 text-13 font-medium hover:text-primary-strong lg:inline-flex"
            >
              List your unit
            </Link>
          )}
          {home ? (
            <Button asChild size="sm" className="h-44 lg:h-32">
              <Link to={home.to}>{home.label}</Link>
            </Button>
          ) : (
            <Button asChild variant="outline" size="sm" className="h-44 lg:h-32">
              <Link to={paths.logIn}>Log in</Link>
            </Button>
          )}
          <PhoneMenu me={me.data} />
        </nav>
      </div>
    </header>
  );
}

function PhoneMenu({ me }: { me?: MeResponse }) {
  const [open, setOpen] = useState(false);
  // Set when "How it works" closes the menu, so the page scrolls after the sheet lets go of it.
  const scrollAfterClose = useRef(false);
  const home = me ? homeLink(me) : null;

  function goToHowItWorks(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    scrollAfterClose.current = true;
    setOpen(false);
  }

  const linkClass = 'flex min-h-60 items-center text-20 font-semibold hover:text-primary-strong';

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Menu" className="lg:hidden">
          <MenuIcon />
        </Button>
      </SheetTrigger>
      <SheetContent
        side="right"
        className="lg:hidden"
        onCloseAutoFocus={(event) => {
          if (!scrollAfterClose.current) return;
          scrollAfterClose.current = false;
          event.preventDefault();
          history.replaceState(null, '', `#${HOW_IT_WORKS}`);
          document.getElementById(HOW_IT_WORKS)?.scrollIntoView();
        }}
      >
        <SheetHeader className="h-72 justify-center pt-0">
          <SheetTitle>Menu</SheetTitle>
        </SheetHeader>
        <SheetBody>
          <nav aria-label="Menu">
            <ul className="flex flex-col divide-y divide-border">
              <li>
                <a href={`#${HOW_IT_WORKS}`} onClick={goToHowItWorks} className={linkClass}>
                  How it works
                </a>
              </li>
              {home?.account && (
                <li>
                  <Link to={home.account} onClick={() => setOpen(false)} className={linkClass}>
                    Account
                  </Link>
                </li>
              )}
              {!home && (
                <li>
                  <Link to={paths.ownerSignUp} onClick={() => setOpen(false)} className={linkClass}>
                    List your unit
                  </Link>
                </li>
              )}
            </ul>
          </nav>
        </SheetBody>
        <SheetFooter className="pb-[max(17px,env(safe-area-inset-bottom))]">
          {home ? (
            <>
              <Button asChild size="lg">
                <Link to={home.to} onClick={() => setOpen(false)}>
                  {home.label}
                </Link>
              </Button>
              <LogOutDialog onDone={() => setOpen(false)}>
                <Button variant="ghost" size="lg" className="text-danger-strong hover:text-danger-strong">
                  Log out
                </Button>
              </LogOutDialog>
            </>
          ) : (
            <>
              <Button asChild size="lg">
                <Link to={paths.signUp} onClick={() => setOpen(false)}>
                  Create an account
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to={paths.logIn} onClick={() => setOpen(false)}>
                  Log in
                </Link>
              </Button>
            </>
          )}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
