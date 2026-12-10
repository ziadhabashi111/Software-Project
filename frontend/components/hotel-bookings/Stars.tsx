/** A 1 to 5 rating shown as stars, with the number for screen readers. */
export function Stars({ rating }: { rating: number }) {
  const full = Math.round(rating);
  return (
    <span className="text-warning" aria-label={`${rating} out of 5 stars`}>
      <span aria-hidden="true">
        {'★'.repeat(full)}
        <span className="text-border">{'★'.repeat(5 - full)}</span>
      </span>
    </span>
  );
}
