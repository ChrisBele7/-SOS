import { useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useAuthStore } from '@/store/useAuthStore';
import { useT } from '@/i18n';
import { authApi, storageApi } from '@/lib/api';
import { Button, Card, H1, Muted, Screen, TextField } from '@/components/ui';
import { Avatar } from '@/components/Avatar';
import { LangToggle } from '@/components/LangToggle';

export function ProfileScreen() {
  const t = useT();
  const { session, profile, technicianDetails, refresh, signOut } =
    useAuthStore();
  const userId = session?.user.id;

  const [name, setName] = useState(profile?.full_name ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const save = async () => {
    if (!userId) return;
    setSaving(true);
    try {
      await authApi.updateProfile(userId, { full_name: name, phone });
      await refresh();
      Alert.alert(t('appName'), t('profile_saved'));
    } catch (e: any) {
      Alert.alert(t('appName'), e?.message ?? t('err_generic'));
    } finally {
      setSaving(false);
    }
  };

  const changePhoto = async () => {
    if (!userId) return;
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
    });
    if (res.canceled || !res.assets[0]) return;
    const asset = res.assets[0];
    setUploading(true);
    try {
      const url = await storageApi.uploadAvatar(userId, {
        uri: asset.uri,
        name: asset.fileName ?? 'avatar.jpg',
        mimeType: asset.mimeType,
      });
      await authApi.updateProfile(userId, { avatar_url: url });
      await refresh();
    } catch (e: any) {
      Alert.alert(t('appName'), e?.message ?? t('err_generic'));
    } finally {
      setUploading(false);
    }
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: 24, gap: 20 }}>
        <View className="flex-row items-center justify-between">
          <H1>{t('profile_title')}</H1>
          <LangToggle />
        </View>

        <View className="items-center gap-3">
          <Avatar uri={profile?.avatar_url} name={name} size={96} testID="profile-avatar" />
          <Button
            testID="profile-change-photo-button"
            variant="outline"
            label={t('profile_change_photo')}
            onPress={changePhoto}
            loading={uploading}
            className="h-11 px-4"
          />
        </View>

        <View className="gap-4">
          <TextField
            testID="profile-name-input"
            label={t('profile_name')}
            value={name}
            onChangeText={setName}
            placeholder="—"
          />
          <TextField
            testID="profile-phone-input"
            label={t('profile_phone')}
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            placeholder="—"
          />
          <View>
            <Text className="text-cloud/70 text-sm font-semibold mb-2">
              {t('profile_role')}
            </Text>
            <Text className="text-cloud text-base capitalize">
              {profile?.role === 'technician'
                ? t('role_technician')
                : t('role_client')}
            </Text>
          </View>
        </View>

        {technicianDetails ? (
          <Card testID="profile-tech-stats" className="flex-row justify-between">
            <View className="items-center">
              <Text className="text-cloud text-xl font-extrabold">
                {technicianDetails.completed_jobs}
              </Text>
              <Muted>{t('profile_completed')}</Muted>
            </View>
            <View className="items-center">
              <Text className="text-cloud text-xl font-extrabold">
                {technicianDetails.ratings_avg.toFixed(1)}
              </Text>
              <Muted>{t('profile_rating')}</Muted>
            </View>
            <View className="items-center">
              <Text className="text-cloud text-xl font-extrabold">
                {technicianDetails.penalty_count}
              </Text>
              <Muted>{t('profile_penalties')}</Muted>
            </View>
          </Card>
        ) : null}

        <View className="gap-3">
          <Button
            testID="profile-save-button"
            label={t('save')}
            onPress={save}
            loading={saving}
          />
          <Button
            testID="profile-signout-button"
            variant="outline"
            label={t('profile_signout')}
            onPress={signOut}
          />
        </View>
      </ScrollView>
    </Screen>
  );
}
