import { Platform, View } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import type { Coords } from '@/lib/location';

const provider = Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined;

/**
 * Read-only tracking map: shows the job location and, when present, the
 * technician's live position (fed by the Presence channel — never a table).
 */
export function TrackMap({
  job,
  technician,
  height = 260,
  testID,
}: {
  job: Coords;
  technician?: Coords | null;
  height?: number;
  testID?: string;
}) {
  return (
    <View
      testID={testID}
      className="rounded-2xl overflow-hidden border border-ink-muted"
      style={{ height }}
    >
      <MapView
        provider={provider}
        style={{ flex: 1 }}
        region={{
          latitude: technician?.lat ?? job.lat,
          longitude: technician?.lng ?? job.lng,
          latitudeDelta: 0.03,
          longitudeDelta: 0.03,
        }}
      >
        <Marker
          coordinate={{ latitude: job.lat, longitude: job.lng }}
          title="Job"
          pinColor="#E5342B"
        />
        {technician ? (
          <Marker
            coordinate={{ latitude: technician.lat, longitude: technician.lng }}
            title="Technician"
            pinColor="#F5A524"
          />
        ) : null}
      </MapView>
    </View>
  );
}
