import { Link } from 'react-router';

export function NotFoundPage() {
  return (
    <main className="mx-auto max-w-md p-27">
      <h1 className="text-20 font-semibold">Page not found</h1>
      <Link to="/" className="mt-17 inline-block underline">
        Go to the home page
      </Link>
    </main>
  );
}
