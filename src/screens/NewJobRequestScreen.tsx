import { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useAuthStore } from '@/store/useAuthStore';
import { useJobStore } from '@/store/useJobStore';
import { useT } from '@/i18n';
import { Button, H2, Muted, Screen, TextField } from '@/components/ui';
import { PinMap } from '@/components/PinMap';
import { CATEGORIES, CATEGORY_BY_KEY } from '@/constants/categories';
import { getCurrentCoords, type Coords } from '@/lib/location';
import { uuidv4 } from '@/lib/uuid';
import { jobPhotoPath, uploadToJobPhotos } from '@/lib/api/storage';
import type { RootStackParamList } from '@/navigation/types';
import type { TradeCategory } from '@/types/database';

export function NewJobRequestScreen() {
  const t = useT();
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const clientId = useAuthStore((s) => s.session?.user.id);
  const createJob = useJobStore((s) => s.createJob);

  const [category, setCategory] = useState<TradeCategory | null>(null);
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [coords, setCoords] = useState<Coords | null>(null);
  const [photo, setPhoto] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getCurrentCoords().then(setCoords);
  }, []);

  const pickPhoto = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
    });
    if (!res.canceled && res.assets[0]) setPhoto(res.assets[0]);
  };

  const estimate = category ? CATEGORY_BY_KEY[category].estimateEur : null;

  const submit = async () => {
    if (!clientId || !category || !coords) {
      Alert.alert(t('appName'), t('err_generic'));
      return;
    }
    setSaving(true);
    try {
      // Pre-generate the job id so the (optional) photo can be uploaded into
      // job-photos/{jobId}/... — the storage RLS policy needs the job row to
      // exist first, and the client cannot UPDATE photo_url after insert, so we
      // set the path at insert time and upload right after.
      const jobId = uuidv4();
      let photo_url: string | null = null;
      const file = photo
        ? {
            uri: photo.uri,
            name: photo.fileName ?? 'photo.jpg',
            mimeType: photo.mimeType,
          }
        : null;
      if (file) photo_url = jobPhotoPath(jobId, file);

      const job = await createJob({
        id: jobId,
        client_id: clientId,
        category,
        description: description.trim() || null,
        address: address.trim() || null,
        location_lat: coords.lat,
        location_lng: coords.lng,
        photo_url,
      });

      if (file && photo_url) {
        try {
          await uploadToJobPhotos(photo_url, file);
        } catch {
          // Non-fatal: the job is created; the photo just won't resolve.
        }
      }

      nav.replace('JobTracking', { jobId: job.id });
    } catch (e: any) {
      Alert.alert(t('appName'), e?.message ?? t('err_generic'));
      setSaving(false);
    }
  };

  return (
    <Screen>
      <View className="px-6 pt-4 flex-row items-center justify-between">
        <H2>{t('newjob_title')}</H2>
        <TouchableOpacity
          testID="newjob-close-button"
          onPress={() => nav.goBack()}
        >
          <Ionicons name="close" size={26} color="#9CA3AF" />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 24, gap: 20 }}
        keyboardShouldPersistTaps="handled"
      >
        <View className="gap-3">
          <Text className="text-cloud/70 text-sm font-semibold">
            {t('newjob_category')}
          </Text>
          <View className="flex-row gap-3">
            {CATEGORIES.map((c) => {
              const active = category === c.key;
              return (
                <TouchableOpacity
                  key={c.key}
                  testID={`newjob-cat-${c.key}`}
                  onPress={() => setCategory(c.key)}
                  className={`flex-1 items-center gap-2 py-4 rounded-2xl border ${
                    active ? 'bg-sos/20 border-sos' : 'bg-ink-soft border-ink-muted'
                  }`}
                >
                  <Ionicons
                    name={
                      c.key === 'plumber'
                        ? 'water'
                        : c.key === 'electrician'
                          ? 'flash'
                          : 'key'
                    }
                    size={22}
                    color={active ? '#FF6A5E' : '#9CA3AF'}
                  />
                  <Text className="text-cloud text-xs font-semibold">
                    {t(`cat_${c.key}` as any)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {estimate ? (
          <View className="flex-row items-center justify-between bg-ink-soft rounded-2xl px-4 py-3 border border-ink-muted">
            <Muted>{t('newjob_estimate')}</Muted>
            <Text
              testID="newjob-estimate"
              className="text-beacon font-extrabold text-base"
            >
              €{estimate.min} – €{estimate.max}
            </Text>
          </View>
        ) : null}

        <TextField
          testID="newjob-description-input"
          label={t('newjob_description')}
          value={description}
          onChangeText={setDescription}
          multiline
          placeholder={t('newjob_description_ph')}
        />

        <View className="gap-2">
          <Text className="text-cloud/70 text-sm font-semibold">
            {t('newjob_photo')}{' '}
            <Text className="text-cloud/40">({t('optional')})</Text>
          </Text>
          {photo ? (
            <TouchableOpacity testID="newjob-photo-preview" onPress={pickPhoto}>
              <Image
                source={{ uri: photo.uri }}
                style={{ width: '100%', height: 160, borderRadius: 16 }}
              />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              testID="newjob-add-photo-button"
              onPress={pickPhoto}
              className="h-28 rounded-2xl border border-dashed border-ink-muted items-center justify-center bg-ink-soft"
            >
              <Ionicons name="camera-outline" size={26} color="#9CA3AF" />
              <Muted className="mt-1">{t('newjob_add_photo')}</Muted>
            </TouchableOpacity>
          )}
        </View>

        <TextField
          testID="newjob-address-input"
          label={t('newjob_address')}
          value={address}
          onChangeText={setAddress}
          placeholder={t('newjob_address_ph')}
        />

        <View className="gap-2">
          <Text className="text-cloud/70 text-sm font-semibold">
            {t('newjob_location')}
          </Text>
          <Muted>{t('newjob_pick_hint')}</Muted>
          <PinMap testID="newjob-map" coords={coords} onPick={setCoords} />
        </View>

        <Button
          testID="newjob-submit-button"
          label={t('newjob_submit')}
          onPress={submit}
          loading={saving}
          disabled={!category || !coords}
        />
      </ScrollView>
    </Screen>
  );
}
