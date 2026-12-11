/**
 * Placeholder for Noureldin's `<HotelSuggestions itineraryId cityId />`
 * (`components/hotels/`, ITN-25), which is not merged yet. The editor mounts
 * this with the same props so swapping in the real component is a one-line
 * import change (docs/frontend-architecture.md section 6).
 */
export function HotelSuggestionsPlaceholder({
  itineraryId,
  cityId,
}: {
  itineraryId: string;
  cityId: string;
}) {
  return (
    <div
      data-itinerary={itineraryId}
      className="rounded-lg border border-dashed border-border bg-surface-muted p-3 text-sm text-ink-muted"
    >
      Hotel suggestions for this city ({cityId}) will appear here once that
      component is ready.
    </div>
  );
}
