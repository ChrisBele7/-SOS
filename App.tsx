import './global.css';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView, ScrollView, Text, View } from 'react-native';

// Phase 1 placeholder. The full navigation, screens and Zustand stores
// (Sections 7–9) are built in Phase 2. This screen just confirms the project
// boots and Tailwind/NativeWind is wired up. It intentionally does NOT import
// the Supabase client so it renders even before .env is configured.
export default function App() {
  return (
    <SafeAreaView className="flex-1 bg-ink">
      <StatusBar style="light" />
      <ScrollView>
        <View className="p-6 gap-4">
        <View className="mt-6">
          <Text className="text-sos text-4xl font-extrabold">Τεχνίτης SOS</Text>
          <Text className="text-cloud/70 text-base mt-1">
            On-demand emergency home repairs
          </Text>
        </View>

        <View className="bg-ink-soft rounded-2xl p-5 mt-4">
          <Text className="text-beacon font-bold text-lg">Phase 1 ready</Text>
          <Text className="text-cloud/80 mt-2 leading-6">
            Database schema, RPCs, RLS, storage policies and the Supabase
            client + API layer are scaffolded. Run the SQL migrations and set
            your EXPO_PUBLIC_* env vars (see README).
          </Text>
        </View>

        <View className="bg-ink-soft rounded-2xl p-5">
          <Text className="text-cloud font-bold text-lg">Next: Phase 2</Text>
          <Text className="text-cloud/80 mt-2 leading-6">
            Zustand stores, navigation and the app screens (Auth, Role
            selection, Client/Technician home, Job tracking, etc.).
          </Text>
        </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
