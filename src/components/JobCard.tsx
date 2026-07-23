import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Card, Muted, StatusBadge } from '@/components/ui';
import { useT } from '@/i18n';
import type { Job, TradeCategory } from '@/types/database';

export const CATEGORY_ICON: Record<TradeCategory, keyof typeof Ionicons.glyphMap> = {
  plumber: 'water',
  electrician: 'flash',
  locksmith: 'key',
};

export function JobCard({
  job,
  onPress,
  testID,
}: {
  job: Job;
  onPress?: () => void;
  testID?: string;
}) {
  const t = useT();
  return (
    <Card onPress={onPress} testID={testID} className="gap-2">
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-2 flex-1 pr-2">
          <View className="w-9 h-9 rounded-xl bg-sos/15 items-center justify-center">
            <Ionicons name={CATEGORY_ICON[job.category]} size={18} color="#FF6A5E" />
          </View>
          <Text className="text-cloud font-bold text-base" numberOfLines={1}>
            {t(`cat_${job.category}` as any)}
          </Text>
        </View>
        <StatusBadge status={job.status} label={t(`status_${job.status}` as any)} />
      </View>
      {job.description ? (
        <Muted className="text-cloud/70" >{job.description}</Muted>
      ) : null}
      {job.address ? (
        <Text className="text-cloud/40 text-xs" numberOfLines={1}>
          {job.address}
        </Text>
      ) : null}
    </Card>
  );
}
