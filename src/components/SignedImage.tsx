import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, View, type ImageStyle } from 'react-native';
import { storageApi } from '@/lib/api';

/**
 * Renders a private job photo by resolving an on-demand signed URL from the
 * `job-photos` bucket (Architecture Decision #5). `path` is the storage path
 * stored in jobs.photo_url / jobs.completion_photo_url.
 */
export function SignedImage({
  path,
  style,
  testID,
}: {
  path: string | null | undefined;
  style?: ImageStyle;
  testID?: string;
}) {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setUrl(null);
    setFailed(false);
    if (!path) return;
    storageApi
      .getSignedJobPhotoUrl(path)
      .then((u) => active && setUrl(u))
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
    };
  }, [path]);

  if (!path || failed) {
    return <View testID={testID} style={style} className="bg-ink-muted" />;
  }
  if (!url) {
    return (
      <View
        testID={testID}
        style={style}
        className="bg-ink-muted items-center justify-center"
      >
        <ActivityIndicator color="#9CA3AF" />
      </View>
    );
  }
  return (
    <Image
      testID={testID}
      source={{ uri: url }}
      style={style}
      className="bg-ink-muted"
    />
  );
}
