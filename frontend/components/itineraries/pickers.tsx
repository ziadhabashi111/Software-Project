import { fieldInputClassName } from '@/components/ui/FormField';
import type { CityOption, CountryOption } from '@/lib/types/itineraries';

/** A checklist of countries (the dataset is small). ITN-01, ITN-03. */
export function CountryChecklist({
  all,
  selected,
  onChange,
  disabled,
}: {
  all: CountryOption[];
  selected: string[];
  onChange: (codes: string[]) => void;
  disabled?: boolean;
}) {
  function toggle(code: string, on: boolean) {
    onChange(on ? [...selected, code] : selected.filter((c) => c !== code));
  }
  return (
    <div className="max-h-48 overflow-y-auto rounded-lg border border-border bg-surface p-2">
      <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2">
        {all.map((country) => (
          <li key={country.code}>
            <label className="flex items-center gap-2 text-sm text-ink">
              <input
                type="checkbox"
                checked={selected.includes(country.code)}
                disabled={disabled}
                onChange={(e) => toggle(country.code, e.target.checked)}
              />
              {country.name}
            </label>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** A city dropdown grouped by country (ITN-07). Cities come from GET /cities. */
export function CitySelect({
  id,
  cities,
  value,
  onChange,
  disabled,
}: {
  id?: string;
  cities: CityOption[];
  value: string;
  onChange: (cityId: string) => void;
  disabled?: boolean;
}) {
  const byCountry = new Map<string, CityOption[]>();
  for (const city of cities) {
    const list = byCountry.get(city.countryCode) ?? [];
    list.push(city);
    byCountry.set(city.countryCode, list);
  }
  return (
    <select
      id={id}
      className={fieldInputClassName}
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="">Choose a city…</option>
      {[...byCountry.entries()].map(([code, list]) => (
        <optgroup key={code} label={code}>
          {list.map((city) => (
            <option key={city.cityId} value={city.cityId}>
              {city.name}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}

/** The display name for a city id, falling back to the id itself. */
export function cityName(cities: CityOption[], cityId: string): string {
  return cities.find((c) => c.cityId === cityId)?.name ?? cityId;
}
