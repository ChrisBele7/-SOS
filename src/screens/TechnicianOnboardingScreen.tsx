import { useEffect, useState } from 'react';
import { Alert, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '@/store/useAuthStore';
import { useTechStore } from '@/store/useTechStore';
import { useT } from '@/i18n';
import { Button, H1, Muted, Screen, TextField } from '@/components/ui';
import { PinMap } from '@/components/PinMap';
import { CATEGORIES } from '@/constants/categories';
import { getCurrentCoords, type Coords } from '@/lib/location';
import type { TradeCategory } from '@/types/database';

export function TechnicianOnboardingScreen() {
  const t = useT();
  const userId = useAuthStore((s) => s.session?.user.id);
  const refresh = useAuthStore((s) => s.refresh);
  const updateOnboarding = useTechStore((s) => s.updateOnboarding);

  const [cats, setCats] = useState<TradeCategory[]>([]);
  const [rate, setRate] = useState('');
  const [radius, setRadius] = useState('10');
  const [coords, setCoords] = useState<Coords | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getCurrentCoords().then(setCoords);
  }, []);

  const toggleCat = (c: TradeCategory) =>
    setCats((prev) =>
      prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]
    );

  const finish = async () => {
    const hourly = parseFloat(rate);
    const km = parseInt(radius, 10);
    if (!userId || cats.length === 0 || !coords || isNaN(hourly) || isNaN(km)) {
      Alert.alert(t('appName'), t('err_generic'));
      return;
    }
    setSaving(true);
    try {
      await updateOnboarding(userId, {
        trade_categories: cats,
        service_area_lat: coords.lat,
        service_area_lng: coords.lng,
        service_radius_km: km,
        hourly_rate: hourly,
      });
      await refresh(); // clears the onboarding gate
    } catch (e: any) {
      Alert.alert(t('appName'), e?.message ?? t('err_generic'));
      setSaving(false);
    }
  };

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={{ padding: 24, gap: 20 }}
        keyboardShouldPersistTaps="handled"
      >
        <View className="gap-1">
          <H1>{t('onb_title')}</H1>
          <Muted>{t('onb_subtitle')}</Muted>
        </View>

        <View className="gap-3">
          <Text className="text-cloud/70 text-sm font-semibold">
            {t('onb_categories')}
          </Text>
          <View className="flex-row flex-wrap gap-3">
            {CATEGORIES.map((c) => {
              const active = cats.includes(c.key);
              return (
                <TouchableOpacity
                  key={c.key}
                  testID={`onb-cat-${c.key}`}
                  onPress={() => toggleCat(c.key)}
                  className={`flex-row items-center gap-2 px-4 py-3 rounded-2xl border ${
                    active
                      ? 'bg-sos/20 border-sos'
                      : 'bg-ink-soft border-ink-muted'
                  }`}
                >
                  <Ionicons
                    name={active ? 'checkmark-circle' : 'ellipse-outline'}
                    size={18}
                    color={active ? '#FF6A5E' : '#6B7280'}
                  />
                  <Text className="text-cloud font-semibold">
                    {t(`cat_${c.key}` as any)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <TextField
          testID="onb-rate-input"
          label={t('onb_rate')}
          value={rate}
          onChangeText={setRate}
          keyboardType="numeric"
          placeholder={t('onb_rate_ph')}
        />

        <TextField
          testID="onb-radius-input"
          label={t('onb_radius')}
          value={radius}
          onChangeText={setRadius}
          keyboardType="numeric"
          placeholder="10"
        />

        <View className="gap-2">
          <Text className="text-cloud/70 text-sm font-semibold">
            {t('onb_area')}
          </Text>
          <Muted>{t('onb_area_hint')}</Muted>
          <PinMap testID="onb-map" coords={coords} onPick={setCoords} />
        </View>

        <Button
          testID="onb-finish-button"
          label={t('onb_finish')}
          onPress={finish}
          loading={saving}
        />
      </ScrollView>
    </Screen>
  );
}
