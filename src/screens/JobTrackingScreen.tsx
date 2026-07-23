import { useEffect, useMemo, useState } from 'react';
import { Alert, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '@/store/useAuthStore';
import { useJobStore } from '@/store/useJobStore';
import { authApi, technicianApi } from '@/lib/api';
import { useT } from '@/i18n';
import {
  Button,
  Card,
  H2,
  Muted,
  Screen,
  StatusBadge,
} from '@/components/ui';
import { Avatar } from '@/components/Avatar';
import { StarRating } from '@/components/StarRating';
import { SignedImage } from '@/components/SignedImage';
import { TrackMap } from '@/components/TrackMap';
import { TextField } from '@/components/ui';
import { VETO_WINDOW_SECONDS } from '@/constants/categories';
import type { RootStackScreenProps } from '@/navigation/types';
import type { Job, Profile, TechnicianDetails } from '@/types/database';

export function JobTrackingScreen({
  route,
  navigation,
}: RootStackScreenProps<'JobTracking'>) {
  const { jobId } = route.params;
  const t = useT();

  const storeJob = useJobStore((s) =>
    s.activeJob?.id === jobId
      ? s.activeJob
      : (s.jobHistory.find((j) => j.id === jobId) ?? null)
  );
  const techLocation = useJobStore((s) => s.techLocation);
  const { vetoJob, cancelJob, markPaid, submitReview } = useJobStore();

  const [job, setJob] = useState<Job | null>(storeJob);
  const [tech, setTech] = useState<Profile | null>(null);
  const [techDetails, setTechDetails] = useState<TechnicianDetails | null>(null);
  const [now, setNow] = useState(Date.now());

  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [reviewed, setReviewed] = useState(false);
  const [busy, setBusy] = useState(false);

  // Sync from store feed
  useEffect(() => {
    if (storeJob) setJob(storeJob);
  }, [storeJob]);

  // Load the technician profile once assigned
  useEffect(() => {
    if (job?.technician_id) {
      authApi.getProfile(job.technician_id).then(setTech).catch(() => {});
      technicianApi
        .getTechnicianDetails(job.technician_id)
        .then(setTechDetails)
        .catch(() => {});
    } else {
      setTech(null);
      setTechDetails(null);
    }
  }, [job?.technician_id]);

  // 1s ticker (drives the veto countdown)
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const secondsLeft = useMemo(() => {
    if (!job?.assigned_at) return 0;
    const elapsed = (now - new Date(job.assigned_at).getTime()) / 1000;
    return Math.max(0, Math.ceil(VETO_WINDOW_SECONDS - elapsed));
  }, [job?.assigned_at, now]);

  if (!job) {
    return (
      <Screen className="items-center justify-center">
        <Muted>{t('loading')}</Muted>
      </Screen>
    );
  }

  const onVeto = async () => {
    setBusy(true);
    try {
      await vetoJob(jobId);
    } catch (e: any) {
      Alert.alert(t('appName'), e?.message ?? t('err_generic'));
    } finally {
      setBusy(false);
    }
  };

  const onCancel = async () => {
    setBusy(true);
    try {
      await cancelJob(jobId);
      navigation.goBack();
    } catch (e: any) {
      Alert.alert(t('appName'), e?.message ?? t('err_generic'));
    } finally {
      setBusy(false);
    }
  };

  const onReview = async () => {
    if (rating < 1) return;
    setBusy(true);
    try {
      await submitReview(jobId, rating, comment.trim() || undefined);
      setReviewed(true);
    } catch (e: any) {
      Alert.alert(t('appName'), e?.message ?? t('err_generic'));
    } finally {
      setBusy(false);
    }
  };

  const TechCard = () =>
    tech ? (
      <Card className="flex-row items-center gap-4">
        <Avatar uri={tech.avatar_url} name={tech.full_name} size={56} />
        <View className="flex-1">
          <Text className="text-cloud font-bold text-base">
            {tech.full_name ?? '—'}
          </Text>
          <View className="flex-row items-center gap-3 mt-1">
            <View className="flex-row items-center gap-1">
              <Ionicons name="star" size={14} color="#F5A524" />
              <Muted>{(techDetails?.ratings_avg ?? 0).toFixed(1)}</Muted>
            </View>
            <Muted>
              {techDetails?.completed_jobs ?? 0} {t('track_jobs_done')}
            </Muted>
          </View>
        </View>
      </Card>
    ) : null;

  const showVeto = job.status === 'assigned' && secondsLeft > 0;

  return (
    <Screen>
      <View className="px-6 pt-4 flex-row items-center justify-between">
        <H2>{t('track_title')}</H2>
        <TouchableOpacity testID="track-close-button" onPress={() => navigation.goBack()}>
          <Ionicons name="close" size={26} color="#9CA3AF" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ padding: 24, gap: 16 }}>
        <StatusBadge
          testID="track-status-badge"
          status={job.status}
          label={t(`status_${job.status}` as any)}
        />

        {/* PENDING */}
        {job.status === 'pending' ? (
          <Card className="gap-2 items-center py-8">
            <Ionicons name="search" size={36} color="#F5A524" />
            <Text className="text-cloud font-bold text-lg">
              {t('track_pending_title')}
            </Text>
            <Muted className="text-center">{t('track_pending_desc')}</Muted>
          </Card>
        ) : null}

        {/* ASSIGNED (veto window) */}
        {job.status === 'assigned' ? (
          <View className="gap-4" testID="track-assigned-section">
            <Text className="text-cloud font-bold text-lg">
              {t('track_assigned_title')}
            </Text>
            <TechCard />
            {showVeto ? (
              <Card className="gap-3 border-beacon/40">
                <View className="flex-row items-center justify-between">
                  <Muted>{t('track_veto_hint')}</Muted>
                  <Text
                    testID="track-countdown"
                    className="text-beacon font-extrabold text-2xl"
                  >
                    {secondsLeft}s
                  </Text>
                </View>
                <Button
                  testID="track-veto-button"
                  variant="danger"
                  label={t('track_veto_button')}
                  onPress={onVeto}
                  loading={busy}
                />
              </Card>
            ) : (
              <Muted testID="track-finalized">{t('track_finalized')}</Muted>
            )}
          </View>
        ) : null}

        {/* EN ROUTE — live map via Presence */}
        {job.status === 'en_route' ? (
          <View className="gap-4">
            <Text className="text-cloud font-bold text-lg">
              {t('track_enroute_title')}
            </Text>
            <TechCard />
            <TrackMap
              testID="track-map"
              job={{ lat: job.location_lat, lng: job.location_lng }}
              technician={
                techLocation
                  ? { lat: techLocation.lat, lng: techLocation.lng }
                  : null
              }
            />
          </View>
        ) : null}

        {/* IN PROGRESS */}
        {job.status === 'in_progress' ? (
          <View className="gap-4">
            <Text className="text-cloud font-bold text-lg">
              {t('track_inprogress_title')}
            </Text>
            <TechCard />
          </View>
        ) : null}

        {/* COMPLETED */}
        {job.status === 'completed' ? (
          <View className="gap-4" testID="track-completed-section">
            <Text className="text-safe font-bold text-lg">
              {t('track_completed_title')}
            </Text>
            {job.completion_photo_url ? (
              <SignedImage
                path={job.completion_photo_url}
                style={{ width: '100%', height: 180, borderRadius: 16 }}
              />
            ) : null}
            {job.completion_notes ? (
              <Card>
                <Muted>{job.completion_notes}</Muted>
              </Card>
            ) : null}

            <Card className="gap-3">
              <Text className="text-cloud font-semibold">
                {reviewed ? t('track_review_thanks') : t('track_rate')}
              </Text>
              {!reviewed ? (
                <>
                  <StarRating value={rating} onChange={setRating} testID="track-stars" />
                  <TextField
                    testID="track-review-input"
                    value={comment}
                    onChangeText={setComment}
                    multiline
                    placeholder={t('track_review_ph')}
                  />
                  <Button
                    testID="track-submit-review-button"
                    label={t('track_submit_review')}
                    onPress={onReview}
                    loading={busy}
                    disabled={rating < 1}
                  />
                </>
              ) : null}
            </Card>

            <Button
              testID="track-mark-paid-button"
              variant={job.is_paid ? 'outline' : 'success'}
              label={job.is_paid ? t('track_paid') : t('track_mark_paid')}
              onPress={() => markPaid(jobId)}
              disabled={job.is_paid}
            />
          </View>
        ) : null}

        {/* Client cancel — only while pending */}
        {job.status === 'pending' ? (
          <Button
            testID="track-cancel-request-button"
            variant="outline"
            label={t('track_cancel_request')}
            onPress={onCancel}
            loading={busy}
          />
        ) : null}
      </ScrollView>
    </Screen>
  );
}
