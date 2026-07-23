import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';

import { useAuthStore } from '@/store/useAuthStore';
import { useT } from '@/i18n';
import type { RootStackParamList, TabParamList } from '@/navigation/types';

import { AuthScreen } from '@/screens/AuthScreen';
import { RoleSelectionScreen } from '@/screens/RoleSelectionScreen';
import { TechnicianOnboardingScreen } from '@/screens/TechnicianOnboardingScreen';
import { ClientHomeScreen } from '@/screens/ClientHomeScreen';
import { TechnicianHomeScreen } from '@/screens/TechnicianHomeScreen';
import { ProfileScreen } from '@/screens/ProfileScreen';
import { NewJobRequestScreen } from '@/screens/NewJobRequestScreen';
import { JobTrackingScreen } from '@/screens/JobTrackingScreen';
import { JobDetailScreen } from '@/screens/JobDetailScreen';

const RootStack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();

function Loading() {
  return (
    <View className="flex-1 items-center justify-center bg-ink">
      <ActivityIndicator size="large" color="#E5342B" />
    </View>
  );
}

function HomeScreen() {
  const role = useAuthStore((s) => s.profile?.role);
  return role === 'technician' ? <TechnicianHomeScreen /> : <ClientHomeScreen />;
}

function MainTabs() {
  const t = useT();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: '#E5342B',
        tabBarInactiveTintColor: '#6B7280',
        tabBarStyle: {
          backgroundColor: '#0B0F14',
          borderTopColor: '#232B36',
        },
        tabBarIcon: ({ color, size }) => (
          <Ionicons
            name={route.name === 'Home' ? 'home' : 'person'}
            size={size}
            color={color}
          />
        ),
      })}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{ title: t('tab_home') }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{ title: t('tab_profile') }}
      />
    </Tab.Navigator>
  );
}

export function RootNavigator() {
  const { session, profile, technicianDetails, loading, init } = useAuthStore();

  useEffect(() => {
    init();
  }, [init]);

  if (loading) return <Loading />;

  // Not logged in -> Auth stack
  if (!session) return <AuthScreen />;

  // Session exists but profile not loaded yet
  if (!profile) return <Loading />;

  // Role gate
  if (!profile.role) return <RoleSelectionScreen />;

  // Onboarding gate (technicians only)
  if (profile.role === 'technician' && !technicianDetails) {
    return <TechnicianOnboardingScreen />;
  }

  // Main app
  return (
    <RootStack.Navigator screenOptions={{ headerShown: false }}>
      <RootStack.Screen name="Tabs" component={MainTabs} />
      <RootStack.Group screenOptions={{ presentation: 'modal' }}>
        <RootStack.Screen name="NewJobRequest" component={NewJobRequestScreen} />
        <RootStack.Screen name="JobTracking" component={JobTrackingScreen} />
        <RootStack.Screen name="JobDetail" component={JobDetailScreen} />
      </RootStack.Group>
    </RootStack.Navigator>
  );
}
