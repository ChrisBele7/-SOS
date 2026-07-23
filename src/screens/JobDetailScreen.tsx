import { useEffect, useState } from 'react';
import { Alert, Image, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useAuthStore } from '@/store/useAuthStore';
import { useTechStore } from '@/store/useTechStore';
import { jobsApi, storageApi } from '@/lib/api';
import { useT } from '@/i18n';
import {
  Button,
  Card,
  H2,
  Muted,
  Screen,
  StatusBadge,
  TextField,
} from '@/components/ui';
import { SignedImage } from '@/components/SignedImage';
import { TrackMap } from '@/components/TrackMap';
import { CATEGORY_ICON } from '@/components/JobCard';
import type { RootStackScreenProps } from '@/navigation/types';
import type { Job } from '@/types/database';

export function JobDetailScreen({
  route,
  navigation,
}: RootStackScreenProps<'JobDetail'>) {
  const { jobId } = route.params;
  const t = useT();
  const userId = useAuthStore((s) => s.session?.user.id);

  const storeJob = useTechStore((s) =>
    s.activeJob?.id === jobId
      ? s.activeJob
      : (s.nearbyJobs.find((j) => j.id === jobId) ?? null)
  );
  const { acceptJob, declineJob, updateJobStatus, releaseJob } = useTechStore();

  const [job, setJob] = useState<Job | null>(storeJob);
  const [notes, setNotes] = useState('');
  const [photo, setPhoto] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [releasing, setReleasing] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    jobsApi.getJob(jobId).then(setJob).catch(() => {});
  }, [jobId]);
  useEffect(() => {
    if (storeJob) setJob(storeJob);
  }, [storeJob]);

  if (!job) {
    return (
      <Screen className="items-center justify-center">
        <Muted>{t('loading')}</Muted>
      </Screen>
    );
  }

  const isMine = job.technician_id === userId;

  const wrap = (fn: () => Promise<void>) => async () => {
    setBusy(true);
    try {
      await fn();
    } catch (e: any) {
      Alert.alert(t('appName'), e?.message ?? t('err_generic'));
    } finally {
      setBusy(false);
    }
  };

  const onAccept = wrap(async () => {
    const updated = await acceptJob(jobId);
    setJob(updated);
  });

  const onDecline = wrap(async () => {
    await declineJob(jobId);
    navigation.goBack();
  });

  const onEnRoute = wrap(async () => {
    if (!userId) return;
    const updated = await updateJobStatus(jobId, 'en_route', userId);
    setJob(updated);
  });

  const onInProgress = wrap(async () => {
    if (!userId) return;
    const updated = await updateJobStatus(jobId, 'in_progress', userId);
    setJob(updated);
  });

  const pickPhoto = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
    });
    if (!res.canceled && res.assets[0]) setPhoto(res.assets[0]);
  };

  const onComplete = wrap(async () => {
    if (!userId) return;
    let completion_photo_url: string | undefined;
    if (photo) {
      completion_photo_url = await storageApi.uploadJobPhoto(jobId, {
        uri: photo.uri,
        name: photo.fileName ?? 'completion.jpg',
        mimeType: photo.mimeType,
      });
    }
    await updateJobStatus(jobId, 'completed', userId, {
      completion_notes: notes.trim() || undefined,
      completion_photo_url,
    });
    navigation.goBack();
  });

  const onRelease = wrap(async () => {
    if (!reason.trim()) return;
    await releaseJob(jobId, reason.trim());
    navigation.goBack();
  });

  return (
    <Screen>
      <View className="px-6 pt-4 flex-row items-center justify-between">
        <H2>{t('detail_title')}</H2>
        <TouchableOpacity testID="detail-close-button" onPress={() => navigation.goBack()}>
          <Ionicons name="close" size={26} color="#9CA3AF" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ padding: 24, gap: 16 }}>
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-2">
            <View className="w-10 h-10 rounded-xl bg-sos/15 items-center justify-center">
              <Ionicons name={CATEGORY_ICON[job.category]} size={20} color="#FF6A5E" />
            </View>
            <Text className="text-cloud text-lg font-bold">
              {t(`cat_${job.category}` as any)}
            </Text>
          </View>
          <StatusBadge status={job.status} label={t(`status_${job.status}` as any)} />
        </View>

        {job.photo_url ? (
          <SignedImage
            path={job.photo_url}
            style={{ width: '100%', height: 180, borderRadius: 16 }}
          />
        ) : null}

        <Card className="gap-1">
          <Muted>{t('detail_description')}</Muted>
          <Text className="text-cloud">{job.description ?? '—'}</Text>
        </Card>

        {job.address ? (
          <Card className="gap-1">
            <Muted>{t('detail_location')}</Muted>
            <Text className="text-cloud">{job.address}</Text>
          </Card>
        ) : null}

        <TrackMap
          testID="detail-map"
          job={{ lat: job.location_lat, lng: job.location_lng }}
        />

        {/* PENDING (nearby) — Accept / Decline */}
        {job.status === 'pending' ? (
          <View className="flex-row gap-3">
            <Button
              testID="detail-decline-button"
              variant="outline"
              label={t('detail_decline')}
              onPress={onDecline}
              className="flex-1"
            />
            <Button
              testID="detail-accept-button"
              label={t('detail_accept')}
              onPress={onAccept}
              loading={busy}
              className="flex-1"
            />
          </View>
        ) : null}

        {/* MY ACTIVE JOB — progress controls */}
        {isMine && job.status === 'assigned' ? (
          <Button
            testID="detail-enroute-button"
            label={t('detail_enroute')}
            onPress={onEnRoute}
            loading={busy}
          />
        ) : null}

        {isMine && job.status === 'en_route' ? (
          <Button
            testID="detail-inprogress-button"
            label={t('detail_inprogress')}
            onPress={onInProgress}
            loading={busy}
          />
        ) : null}

        {isMine && job.status === 'in_progress' ? (
          <View className="gap-3">
            <TextField
              testID="detail-completion-notes-input"
              label={t('detail_completion_notes')}
              value={notes}
              onChangeText={setNotes}
              multiline
              placeholder={t('detail_completion_notes_ph')}
            />
            <View className="gap-2">
              <Muted>{t('detail_completion_photo')}</Muted>
              {photo ? (
                <TouchableOpacity onPress={pickPhoto} testID="detail-completion-photo-preview">
                  <Image
                    source={{ uri: photo.uri }}
                    style={{ width: '100%', height: 140, borderRadius: 16 }}
                  />
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  testID="detail-add-completion-photo-button"
                  onPress={pickPhoto}
                  className="h-24 rounded-2xl border border-dashed border-ink-muted items-center justify-center bg-ink-soft"
                >
                  <Ionicons name="camera-outline" size={24} color="#9CA3AF" />
                </TouchableOpacity>
              )}
            </View>
            <Button
              testID="detail-complete-button"
              variant="success"
              label={t('detail_complete')}
              onPress={onComplete}
              loading={busy}
            />
          </View>
        ) : null}

        {/* RELEASE — available on any of my active statuses (penalized) */}
        {isMine && ['assigned', 'en_route', 'in_progress'].includes(job.status) ? (
          <View className="gap-3 mt-2">
            {!releasing ? (
              <Button
                testID="detail-release-button"
                variant="outline"
                label={t('detail_release')}
                onPress={() => setReleasing(true)}
              />
            ) : (
              <Card className="gap-3 border-sos/40">
                <Muted>{t('detail_release_warning')}</Muted>
                <TextField
                  testID="detail-release-reason-input"
                  value={reason}
                  onChangeText={setReason}
                  multiline
                  placeholder={t('detail_release_reason_ph')}
                />
                <Button
                  testID="detail-release-confirm-button"
                  variant="danger"
                  label={t('detail_release_confirm')}
                  onPress={onRelease}
                  loading={busy}
                  disabled={!reason.trim()}
                />
              </Card>
            )}
          </View>
        ) : null}
      </ScrollView>
    </Screen>
  );
}
