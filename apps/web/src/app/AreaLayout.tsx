import { Link, Outlet } from 'react-router';

// Placeholder shell for the farmer, owner and admin areas. Replace it with the real design.
export function AreaLayout({ area }: { area: string }) {
  return (
    <div className="min-h-dvh">
      <header className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
        <Link to="/" className="font-semibold">
          Jos Strawberries and Greens
        </Link>
        <span className="text-sm text-gray-600">{area}</span>
      </header>
      <main className="mx-auto max-w-3xl p-4">
        <Outlet />
      </main>
    </div>
  );
}
