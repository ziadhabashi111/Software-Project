import Link from 'next/link';
import { loginHref, type ReadableError } from './api-error';

/** The error state of a booking page: log in, not found, no access, or retry. */
export function LoadProblem({
  error,
  returnTo,
  onRetry,
}: {
  error: ReadableError;
  returnTo: string;
  onRetry: () => void;
}) {
  if (error.status === 401) {
    return (
      <p role="alert">
        Log in to see your flight bookings.{' '}
        <Link href={loginHref(returnTo)}>Log in</Link>
      </p>
    );
  }
  if (error.status === 403) {
    return (
      <p role="alert">
        Flight bookings are available to registered travellers only.
      </p>
    );
  }
  if (error.status === 404) {
    return (
      <p role="alert">
        We could not find this booking.{' '}
        <Link href="/flights/bookings">My flight bookings</Link>
      </p>
    );
  }
  return (
    <p role="alert">
      {error.message}{' '}
      <button type="button" onClick={onRetry}>
        Try again
      </button>
    </p>
  );
}
