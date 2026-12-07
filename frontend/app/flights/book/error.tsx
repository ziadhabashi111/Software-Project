'use client';

export default function BookingError({ reset }: { reset: () => void }) {
  return (
    <main>
      <h1>Book your flight</h1>
      <p role="alert">
        Something went wrong while loading this page.{' '}
        <button type="button" onClick={reset}>
          Try again
        </button>
      </p>
    </main>
  );
}
