import { useRef } from 'react';
import { NavLink, useLocation } from 'react-router';
import type { LucideIcon } from 'lucide-react';
import { rememberTabCapsule, useTabCapsule } from '@/lib/motion';
import { cn } from '@/lib/utils';

export interface TabItem {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Match only the exact path (for the area's home tab). */
  end?: boolean;
}

export interface TabAction {
  label: string;
  icon: LucideIcon;
  onClick: () => void;
}

/**
 * Mobile navigation: a floating capsule of 3–4 destinations, inset from the
 * screen edges. The active tab sits in its own lighter capsule and its label
 * turns semibold, so selection never relies on color alone.
 * The area's main action (for owners: "New booking") sits outside the
 * capsule as its own circle. It is never a tab.
 * Pages that use it need bottom padding: pb-116.
 * When a tab is tapped, the capsule slides to it (DD-031, lib/motion.ts).
 */
export function FloatingTabBar({
  items,
  action,
  className,
}: {
  items: TabItem[];
  action?: TabAction;
  className?: string;
}) {
  const nav = useRef<HTMLElement>(null);
  const { pathname } = useLocation();
  useTabCapsule(nav, pathname);

  return (
    <div
      data-tab-bar
      className={cn(
        'pointer-events-none fixed inset-x-0 bottom-0 z-40 flex items-center justify-center gap-10 px-17 pb-[max(17px,env(safe-area-inset-bottom))]',
        className,
      )}
    >
      <nav
        ref={nav}
        aria-label="Main"
        className="pointer-events-auto flex h-60 min-w-0 flex-1 items-center rounded-full bg-surface/90 p-4 shadow-float backdrop-blur-md sm:max-w-[400px]"
      >
        {/* Each tab is as wide as its label plus padding, and spare room is
            shared out, so the active capsule never hugs a long label. */}
        {items.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => rememberTabCapsule(nav.current)}
            className={({ isActive }) =>
              cn(
                'relative flex h-full flex-auto flex-col items-center justify-center gap-2 rounded-full px-6 text-13 text-foreground press',
                isActive ? 'font-semibold' : 'font-medium text-muted-foreground hover:text-foreground',
              )
            }
          >
            {({ isActive }) => (
              <>
                {/* One capsule, drawn in the active tab. GSAP Flip moves it to the next tab. */}
                {isActive && (
                  <span aria-hidden="true" data-flip-id="tab-capsule" className="absolute inset-0 rounded-full bg-field" />
                )}
                <Icon aria-hidden="true" className="relative size-20" />
                {/* A hidden semibold copy reserves the width, so tabs do not shift when the active tab changes. */}
                <span className="relative grid justify-items-center whitespace-nowrap">
                  <span aria-hidden="true" className="invisible col-start-1 row-start-1 font-semibold">
                    {label}
                  </span>
                  <span className="col-start-1 row-start-1">{label}</span>
                </span>
              </>
            )}
          </NavLink>
        ))}
      </nav>
      {action && (
        <button
          type="button"
          onClick={action.onClick}
          aria-label={action.label}
          className="pointer-events-auto flex size-60 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-float press hover:bg-primary-hover"
        >
          <action.icon aria-hidden="true" className="size-27" />
        </button>
      )}
    </div>
  );
}
