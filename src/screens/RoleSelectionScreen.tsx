import { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '@/store/useAuthStore';
import { useT } from '@/i18n';
import { Card, H1, Muted, Screen } from '@/components/ui';
import type { Role } from '@/types/database';

export function RoleSelectionScreen() {
  const t = useT();
  const setRole = useAuthStore((s) => s.setRole);
  const [saving, setSaving] = useState<Role | null>(null);

  const choose = async (role: Role) => {
    setSaving(role);
    try {
      await setRole(role);
      // RootNavigator re-routes automatically once profile.role is set.
    } catch (e: any) {
      Alert.alert(t('appName'), e?.message ?? t('err_generic'));
      setSaving(null);
    }
  };

  const options: {
    role: Role;
    icon: keyof typeof Ionicons.glyphMap;
    title: string;
    desc: string;
  }[] = [
    { role: 'client', icon: 'home', title: t('role_client'), desc: t('role_client_desc') },
    {
      role: 'technician',
      icon: 'construct',
      title: t('role_technician'),
      desc: t('role_technician_desc'),
    },
  ];

  return (
    <Screen className="px-6 justify-center gap-6">
      <View className="gap-2">
        <H1>{t('role_title')}</H1>
        <Muted>{t('role_subtitle')}</Muted>
      </View>

      <View className="gap-4">
        {options.map((o) => (
          <Card
            key={o.role}
            testID={`role-${o.role}-card`}
            onPress={() => choose(o.role)}
            className={`flex-row items-center gap-4 ${
              saving === o.role ? 'opacity-50' : ''
            }`}
          >
            <View className="w-14 h-14 rounded-2xl bg-sos/20 items-center justify-center">
              <Ionicons name={o.icon} size={28} color="#FF6A5E" />
            </View>
            <View className="flex-1">
              <Text className="text-cloud text-lg font-bold">{o.title}</Text>
              <Muted>{o.desc}</Muted>
            </View>
            <Ionicons name="chevron-forward" size={22} color="#6B7280" />
          </Card>
        ))}
      </View>
    </Screen>
  );
}
