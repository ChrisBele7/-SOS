import { Image, Text, View } from 'react-native';

function initials(name?: string | null) {
  if (!name) return '?';
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

export function Avatar({
  uri,
  name,
  size = 56,
  testID,
}: {
  uri?: string | null;
  name?: string | null;
  size?: number;
  testID?: string;
}) {
  const dim = { width: size, height: size, borderRadius: size / 2 };
  if (uri) {
    return (
      <Image
        testID={testID}
        source={{ uri }}
        style={dim}
        className="bg-ink-muted"
      />
    );
  }
  return (
    <View
      testID={testID}
      style={dim}
      className="bg-sos/20 items-center justify-center"
    >
      <Text
        className="text-sos-light font-extrabold"
        style={{ fontSize: size * 0.4 }}
      >
        {initials(name)}
      </Text>
    </View>
  );
}
