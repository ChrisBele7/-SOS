import { Platform, View } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { DEFAULT_COORDS, type Coords } from '@/lib/location';

const provider = Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined;

/** Tap-to-drop-a-pin map used for job location + technician service area. */
export function PinMap({
  coords,
  onPick,
  height = 220,
  testID,
}: {
  coords: Coords | null;
  onPick: (c: Coords) => void;
  height?: number;
  testID?: string;
}) {
  const center = coords ?? DEFAULT_COORDS;
  return (
    <View
      testID={testID}
      className="rounded-2xl overflow-hidden border border-ink-muted"
      style={{ height }}
    >
      <MapView
        provider={provider}
        style={{ flex: 1 }}
        initialRegion={{
          latitude: center.lat,
          longitude: center.lng,
          latitudeDelta: 0.02,
          longitudeDelta: 0.02,
        }}
        onPress={(e) =>
          onPick({
            lat: e.nativeEvent.coordinate.latitude,
            lng: e.nativeEvent.coordinate.longitude,
          })
        }
      >
        {coords ? (
          <Marker
            coordinate={{ latitude: coords.lat, longitude: coords.lng }}
          />
        ) : null}
      </MapView>
    </View>
  );
}
