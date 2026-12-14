import { Link, isRouteErrorResponse, useRouteError } from 'react-router';

export function RouteError() {
  const error = useRouteError();
  const message = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : 'Something went wrong on this page.';

  return (
    <main className="mx-auto max-w-md p-6">
      <h1 className="text-xl font-semibold">This page could not load</h1>
      <p className="mt-2 text-gray-600">{message}</p>
      <Link to="/" className="mt-4 inline-block underline">
        Go to the home page
      </Link>
    </main>
  );
}
