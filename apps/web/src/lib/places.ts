/**
 * Places a farmer can search from, until we pick a map and place-search
 * provider. Each place has the coordinates the search API needs.
 * Farmers can also use their phone's location instead.
 */
export interface Place {
  name: string;
  lat: number;
  lng: number;
}

export const PLACES: Place[] = [
  { name: 'Bukuru, Jos South', lat: 9.792, lng: 8.872 },
  { name: 'Jos town, Jos North', lat: 9.8965, lng: 8.8583 },
  { name: 'Farin Gada, Jos North', lat: 9.9285, lng: 8.8921 },
  { name: 'Rayfield, Jos South', lat: 9.835, lng: 8.905 },
  { name: 'Barkin Ladi', lat: 9.535, lng: 8.895 },
  { name: 'Mangu', lat: 9.517, lng: 9.098 },
  { name: 'Wuse, Abuja', lat: 9.0765, lng: 7.4686 },
  { name: 'Garki, Abuja', lat: 9.0333, lng: 7.4833 },
];

/** Finds a place by its name, or by its first word ("bukuru"). */
export function findPlace(text: string): Place | undefined {
  const q = text.trim().toLowerCase();
  if (!q) return undefined;
  return (
    PLACES.find((p) => p.name.toLowerCase() === q) ??
    PLACES.find((p) => p.name.toLowerCase().split(',')[0] === q.split(',')[0]?.trim())
  );
}

/** The short name of a place: "Bukuru, Jos South" → "Bukuru". */
export const shortPlace = (name: string) => name.split(',')[0]!.trim();
