import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { authApi } from '@/lib/api';
import { useT } from '@/i18n';
import { Button, Screen, TextField } from '@/components/ui';
import { LangToggle } from '@/components/LangToggle';

export function AuthScreen() {
  const t = useT();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!email.trim() || !password) return;
    setLoading(true);
    try {
      if (mode === 'login') {
        await authApi.signIn(email.trim(), password);
      } else {
        const res = await authApi.signUp(email.trim(), password);
        if (!res.session) {
          Alert.alert(t('appName'), t('auth_check_email'));
        }
      }
      // Navigation is driven by the auth-state subscription in useAuthStore.
    } catch (e: any) {
      Alert.alert(t('appName'), e?.message ?? t('err_generic'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1"
      >
        <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
          <View className="px-6 pt-4 flex-row justify-end">
            <LangToggle />
          </View>

          <View className="px-6 flex-1 justify-center gap-6">
            <View className="items-center mb-2">
              <View className="w-16 h-16 rounded-2xl bg-sos items-center justify-center mb-4">
                <Ionicons name="build" size={32} color="#fff" />
              </View>
              <Text className="text-sos text-4xl font-extrabold">
                {t('appName')}
              </Text>
              <Text className="text-cloud/60 mt-1">{t('tagline')}</Text>
            </View>

            <View className="gap-4">
              <Text className="text-cloud text-2xl font-bold">
                {t('auth_welcome')}
              </Text>
              <TextField
                testID="auth-email-input"
                label={t('auth_email')}
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
                placeholder="you@example.com"
              />
              <TextField
                testID="auth-password-input"
                label={t('auth_password')}
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                placeholder="••••••••"
              />
              <Button
                testID="auth-submit-button"
                label={mode === 'login' ? t('auth_login') : t('auth_signup')}
                onPress={submit}
                loading={loading}
              />
              <Button
                testID="auth-toggle-mode-button"
                variant="ghost"
                label={mode === 'login' ? t('auth_to_signup') : t('auth_to_login')}
                onPress={() => setMode(mode === 'login' ? 'signup' : 'login')}
              />
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
