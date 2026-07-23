import { useEffect } from 'react';
import { FlatList, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '@/store/useAuthStore';
import { useJobStore } from '@/store/useJobStore';
import { useT } from '@/i18n';
import { Button, EmptyState, H1, H2, Muted, Screen } from '@/components/ui';
import { JobCard } from '@/components/JobCard';
import type { RootStackParamList } from '@/navigation/types';

export function ClientHomeScreen() {
  const t = useT();
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const clientId = useAuthStore((s) => s.session?.user.id);
  const fullName = useAuthStore((s) => s.profile?.full_name);
  const { activeJob, jobHistory, loadJobs, subscribe, cleanup } = useJobStore();

  useEffect(() => {
    if (!clientId) return;
    loadJobs(clientId);
    subscribe(clientId);
    return () => cleanup();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientId]);

  return (
    <Screen>
      <View className="px-6 pt-4 pb-2 gap-1">
        <Muted>{t('appName')}</Muted>
        <H1>{fullName ? fullName : t('tab_home')}</H1>
      </View>

      <View className="px-6 py-3">
        <Button
          testID="client-new-request-button"
          label={t('client_new_request')}
          onPress={() => nav.navigate('NewJobRequest')}
        />
      </View>

      {activeJob ? (
        <View className="px-6 pb-2 gap-2">
          <Text className="text-cloud/70 text-sm font-semibold uppercase">
            {t('client_active')}
          </Text>
          <JobCard
            testID="client-active-job-card"
            job={activeJob}
            onPress={() =>
              nav.navigate('JobTracking', { jobId: activeJob.id })
            }
          />
        </View>
      ) : null}

      <View className="px-6 pt-3 pb-2 flex-row items-center gap-2">
        <Ionicons name="time-outline" size={18} color="#9CA3AF" />
        <H2>{t('client_recent')}</H2>
      </View>

      <FlatList
        data={jobHistory}
        keyExtractor={(j) => j.id}
        contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 32, gap: 12 }}
        ListEmptyComponent={<EmptyState text={t('client_no_jobs')} />}
        renderItem={({ item }) => (
          <JobCard
            testID={`client-job-${item.id}`}
            job={item}
            onPress={() => nav.navigate('JobTracking', { jobId: item.id })}
          />
        )}
      />
    </Screen>
  );
}
