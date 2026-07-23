import * as Location from 'expo-location';

export interface Coords {
  lat: number;
  lng: number;
}

// Athens fallback if permission denied / location unavailable.
export const DEFAULT_COORDS: Coords = { lat: 37.9838, lng: 23.7275 };

export async function ensureLocationPermission(): Promise<boolean> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  return status === 'granted';
}

export async function getCurrentCoords(): Promise<Coords> {
  const granted = await ensureLocationPermission();
  if (!granted) return DEFAULT_COORDS;
  try {
    const pos = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    return { lat: pos.coords.latitude, lng: pos.coords.longitude };
  } catch {
    return DEFAULT_COORDS;
  }
}
