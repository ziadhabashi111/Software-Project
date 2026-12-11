const regions = new Intl.DisplayNames(['en'], { type: 'region' });

function countryName(code: string): string {
  try {
    return regions.of(code) ?? code;
  } catch {
    // Not a region code: show what the API sent.
    return code;
  }
}

/** "new_york" is the dataset's city id; travellers read "New York". */
export function cityName(cityId: string): string {
  return cityId
    .split(/[_-]/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/** "Cairo, Egypt" */
export function placeLabel(hotel: { city: string; country: string }): string {
  return `${cityName(hotel.city)}, ${countryName(hotel.country)}`;
}
