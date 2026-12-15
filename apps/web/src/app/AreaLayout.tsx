import { Link, Outlet } from 'react-router';

// Placeholder shell for the farmer, owner and admin areas. Replace it with the real design.
export function AreaLayout({ area }: { area: string }) {
  return (
    <div className="min-h-dvh">
      <header className="flex items-center justify-between border-b border-border px-17 py-10">
        <Link to="/" className="font-semibold">
          Jos Strawberries and Grains
        </Link>
        <span className="text-13 text-muted-foreground">{area}</span>
      </header>
      <main className="mx-auto max-w-3xl p-17">
        <Outlet />
      </main>
    </div>
  );
}
