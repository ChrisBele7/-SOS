import { useEffect } from 'react';
import { FlatList, Switch, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '@/store/useAuthStore';
import { useTechStore } from '@/store/useTechStore';
import { useT } from '@/i18n';
import { Card, EmptyState, H1, H2, Muted, Screen } from '@/components/ui';
import { JobCard } from '@/components/JobCard';
import type { RootStackParamList } from '@/navigation/types';

export function TechnicianHomeScreen() {
  const t = useT();
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const techId = useAuthStore((s) => s.session?.user.id);
  const details = useAuthStore((s) => s.technicianDetails);

  const {
    nearbyJobs,
    activeJob,
    availability,
    loadActive,
    subscribeNearby,
    loadNearby,
    setAvailability,
    cleanup,
  } = useTechStore();

  useEffect(() => {
    if (!techId) return;
    // Seed availability from the DB profile.
    useTechStore.setState({ availability: details?.availability ?? false });
    loadActive(techId);
    subscribeNearby();
    if (details?.availability) loadNearby();
    return () => cleanup();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [techId]);

  const toggle = (v: boolean) => {
    if (!techId) return;
    setAvailability(techId, v);
  };

  return (
    <Screen>
      <View className="px-6 pt-4 pb-2">
        <Muted>{t('appName')}</Muted>
        <H1>{t('tab_home')}</H1>
      </View>

      <View className="px-6 pb-2">
        <Card className="flex-row items-center justify-between">
          <View>
            <Text className="text-cloud font-bold text-base">
              {t('tech_availability')}
            </Text>
            <Muted>
              {activeJob
                ? t('tech_locked')
                : availability
                  ? t('tech_available')
                  : t('tech_unavailable')}
            </Muted>
          </View>
          <Switch
            testID="tech-availability-switch"
            value={availability}
            onValueChange={toggle}
            disabled={!!activeJob}
            trackColor={{ false: '#232B36', true: '#16A34A' }}
            thumbColor="#fff"
          />
        </Card>
      </View>

      {activeJob ? (
        <View className="px-6 pb-2 gap-2">
          <Text className="text-cloud/70 text-sm font-semibold uppercase">
            {t('tech_active_job')}
          </Text>
          <JobCard
            testID="tech-active-job-card"
            job={activeJob}
            onPress={() => nav.navigate('JobDetail', { jobId: activeJob.id })}
          />
        </View>
      ) : null}

      <View className="px-6 pt-3 pb-2 flex-row items-center gap-2">
        <Ionicons name="location-outline" size={18} color="#9CA3AF" />
        <H2>{t('tech_nearby')}</H2>
      </View>

      <FlatList
        data={activeJob ? [] : nearbyJobs}
        keyExtractor={(j) => j.id}
        contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 32, gap: 12 }}
        ListEmptyComponent={
          <EmptyState
            text={availability ? t('tech_no_nearby') : t('tech_go_available')}
          />
        }
        renderItem={({ item }) => (
          <JobCard
            testID={`tech-nearby-${item.id}`}
            job={item}
            onPress={() => nav.navigate('JobDetail', { jobId: item.id })}
          />
        )}
      />
    </Screen>
  );
}
