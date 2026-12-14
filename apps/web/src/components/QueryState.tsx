import type { ReactNode } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { ApiError } from '../lib/api';

/**
 * Shows the loading, error and empty states that every data screen needs (PRD,
 * non-functional requirements), then renders `children` with the data.
 * Placeholder look. Restyle it with the design.
 */
export function QueryState<T>({
  query,
  isEmpty,
  empty = 'Nothing here yet.',
  children,
}: {
  query: UseQueryResult<T>;
  isEmpty?: (data: T) => boolean;
  empty?: ReactNode;
  children: (data: T) => ReactNode;
}) {
  if (query.isPending) return <p className="text-muted-foreground">Loading…</p>;

  if (query.isError) {
    const message =
      query.error instanceof ApiError ? query.error.message : 'Could not reach the server.';
    return (
      <div role="alert" className="text-danger-strong">
        <p>{message}</p>
        <button type="button" className="mt-6 underline" onClick={() => query.refetch()}>
          Try again
        </button>
      </div>
    );
  }

  if (isEmpty?.(query.data)) return <p className="text-muted-foreground">{empty}</p>;

  return <>{children(query.data)}</>;
}
