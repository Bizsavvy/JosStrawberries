import { Link } from 'react-router';

// Placeholder. Replace it with the landing page design.
export function LandingPage() {
  return (
    <main className="mx-auto max-w-xl p-6">
      <h1 className="text-2xl font-semibold">Jos Strawberries and Greens</h1>
      <p className="mt-2 text-gray-600">
        Cold storage and refrigerated transport for smallholder farmers.
      </p>
      <nav className="mt-6 flex flex-col gap-2">
        <Link to="/farmer" className="underline">
          Farmer app
        </Link>
        <Link to="/owner" className="underline">
          Owner app
        </Link>
        <Link to="/admin" className="underline">
          Admin app
        </Link>
      </nav>
    </main>
  );
}
