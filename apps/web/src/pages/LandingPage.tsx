import { Link } from 'react-router';

// Placeholder. Replace it with the landing page design.
export function LandingPage() {
  return (
    <main className="mx-auto max-w-xl p-27">
      <h1 className="text-26 font-semibold">Jos Strawberries and Greens</h1>
      <p className="mt-6 text-muted-foreground">
        Cold storage and refrigerated transport for smallholder farmers.
      </p>
      <nav className="mt-27 flex flex-col gap-6">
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
