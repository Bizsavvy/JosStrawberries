/**
 * States and local government areas (LGAs) an owner can list in, with the
 * rough centre of each LGA.
 *
 * The centres are approximate. We use one only when the owner does not share
 * their phone's location, so farmers still see a rough distance. Replace this
 * with a place search when we choose a map provider.
 */
export interface Lga {
  name: string;
  lat: number;
  lng: number;
}

export const AREAS: Record<string, Lga[]> = {
  Plateau: [
    { name: 'Barkin Ladi', lat: 9.53, lng: 8.9 },
    { name: 'Bassa', lat: 9.93, lng: 8.74 },
    { name: 'Bokkos', lat: 9.3, lng: 8.99 },
    { name: 'Jos East', lat: 9.92, lng: 9.05 },
    { name: 'Jos North', lat: 9.8965, lng: 8.8583 },
    { name: 'Jos South', lat: 9.792, lng: 8.872 },
    { name: 'Kanam', lat: 9.6, lng: 10.0 },
    { name: 'Kanke', lat: 9.45, lng: 9.55 },
    { name: 'Langtang North', lat: 9.14, lng: 9.79 },
    { name: 'Langtang South', lat: 8.85, lng: 9.8 },
    { name: 'Mangu', lat: 9.52, lng: 9.1 },
    { name: 'Mikang', lat: 8.95, lng: 9.6 },
    { name: 'Pankshin', lat: 9.33, lng: 9.44 },
    { name: "Qua'an Pan", lat: 8.8, lng: 9.15 },
    { name: 'Riyom', lat: 9.63, lng: 8.77 },
    { name: 'Shendam', lat: 8.88, lng: 9.53 },
    { name: 'Wase', lat: 9.09, lng: 9.96 },
  ],
  FCT: [
    { name: 'Abaji', lat: 8.47, lng: 6.94 },
    { name: 'AMAC', lat: 9.06, lng: 7.49 },
    { name: 'Bwari', lat: 9.28, lng: 7.38 },
    { name: 'Gwagwalada', lat: 8.94, lng: 7.08 },
    { name: 'Kuje', lat: 8.88, lng: 7.23 },
    { name: 'Kwali', lat: 8.88, lng: 7.02 },
  ],
};

export const STATES = Object.keys(AREAS);

/** States a vehicle can serve. Plateau and its neighbours first. */
export const SERVICE_STATES = ['Plateau', 'FCT', 'Kaduna', 'Nasarawa', 'Bauchi', 'Benue', 'Taraba', 'Kano', 'Gombe'];

export const findLga = (state: string, lga: string) => AREAS[state]?.find((l) => l.name === lga);
