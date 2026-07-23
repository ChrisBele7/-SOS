import { Text, TouchableOpacity } from 'react-native';
import { useSettingsStore } from '@/store/useSettingsStore';

export function LangToggle({ testID }: { testID?: string }) {
  const lang = useSettingsStore((s) => s.lang);
  const toggle = useSettingsStore((s) => s.toggleLang);
  return (
    <TouchableOpacity
      testID={testID ?? 'lang-toggle'}
      onPress={toggle}
      className="px-3 py-1.5 rounded-full bg-ink-muted"
    >
      <Text className="text-cloud font-bold text-xs">
        {lang === 'el' ? 'EL · Ελληνικά' : 'EN · English'}
      </Text>
    </TouchableOpacity>
  );
}
