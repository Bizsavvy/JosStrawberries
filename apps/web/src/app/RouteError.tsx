import { Link, isRouteErrorResponse, useRouteError } from 'react-router';

export function RouteError() {
  const error = useRouteError();
  const message = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : 'Something went wrong on this page.';

  return (
    <main className="mx-auto max-w-md p-27">
      <h1 className="text-20 font-semibold">This page could not load</h1>
      <p className="mt-6 text-muted-foreground">{message}</p>
      <Link to="/" className="mt-17 inline-block underline">
        Go to the home page
      </Link>
    </main>
  );
}
