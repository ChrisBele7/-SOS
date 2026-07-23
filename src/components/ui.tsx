import { ReactNode } from 'react';
import {
  ActivityIndicator,
  Text,
  TextInput,
  TextInputProps,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type ButtonVariant = 'primary' | 'danger' | 'success' | 'outline' | 'ghost';

const VARIANT: Record<ButtonVariant, { container: string; text: string }> = {
  primary: { container: 'bg-sos active:bg-sos-dark', text: 'text-white' },
  danger: { container: 'bg-sos-dark active:opacity-80', text: 'text-white' },
  success: { container: 'bg-safe active:opacity-80', text: 'text-white' },
  outline: {
    container: 'border border-cloud/25 active:bg-ink-muted',
    text: 'text-cloud',
  },
  ghost: { container: 'active:bg-ink-muted', text: 'text-cloud/80' },
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled,
  loading,
  className = '',
  testID,
}: {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  loading?: boolean;
  className?: string;
  testID?: string;
}) {
  const v = VARIANT[variant];
  const isDisabled = disabled || loading;
  return (
    <TouchableOpacity
      testID={testID}
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={0.85}
      className={`h-14 rounded-2xl items-center justify-center px-5 ${v.container} ${
        isDisabled ? 'opacity-50' : ''
      } ${className}`}
    >
      {loading ? (
        <ActivityIndicator color="#fff" />
      ) : (
        <Text className={`text-base font-bold ${v.text}`}>{label}</Text>
      )}
    </TouchableOpacity>
  );
}

export function TextField({
  label,
  testID,
  className = '',
  ...props
}: TextInputProps & { label?: string; testID?: string; className?: string }) {
  return (
    <View className={className}>
      {label ? (
        <Text className="text-cloud/70 text-sm font-semibold mb-2">{label}</Text>
      ) : null}
      <TextInput
        testID={testID}
        placeholderTextColor="#6B7280"
        className={`bg-ink-soft text-cloud rounded-2xl px-4 py-4 text-base border border-ink-muted ${
          props.multiline ? 'min-h-[96px]' : ''
        }`}
        style={props.multiline ? { textAlignVertical: 'top' } : undefined}
        {...props}
      />
    </View>
  );
}

export function Card({
  children,
  className = '',
  onPress,
  testID,
}: {
  children: ReactNode;
  className?: string;
  onPress?: () => void;
  testID?: string;
}) {
  const cls = `bg-ink-soft rounded-2xl p-4 border border-ink-muted ${className}`;
  if (onPress) {
    return (
      <TouchableOpacity
        testID={testID}
        onPress={onPress}
        activeOpacity={0.85}
        className={cls}
      >
        {children}
      </TouchableOpacity>
    );
  }
  return (
    <View testID={testID} className={cls}>
      {children}
    </View>
  );
}

export function Screen({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <SafeAreaView className="flex-1 bg-ink" edges={['top', 'bottom']}>
      <View className={`flex-1 ${className}`}>{children}</View>
    </SafeAreaView>
  );
}

export function H1({ children }: { children: ReactNode }) {
  return <Text className="text-cloud text-3xl font-extrabold">{children}</Text>;
}

export function H2({ children }: { children: ReactNode }) {
  return <Text className="text-cloud text-xl font-bold">{children}</Text>;
}

export function Muted({
  children,
  className = '',
  testID,
}: {
  children: ReactNode;
  className?: string;
  testID?: string;
}) {
  return (
    <Text testID={testID} className={`text-cloud/60 text-sm ${className}`}>
      {children}
    </Text>
  );
}

const STATUS_STYLE: Record<string, string> = {
  pending: 'bg-beacon/20 text-beacon',
  assigned: 'bg-sos/20 text-sos-light',
  en_route: 'bg-blue-500/20 text-blue-300',
  in_progress: 'bg-blue-500/20 text-blue-300',
  completed: 'bg-safe/20 text-safe',
  cancelled: 'bg-cloud/10 text-cloud/50',
};

export function StatusBadge({
  status,
  label,
  testID,
}: {
  status: string;
  label: string;
  testID?: string;
}) {
  return (
    <View
      testID={testID}
      className={`px-3 py-1 rounded-full self-start ${
        STATUS_STYLE[status] ?? 'bg-cloud/10 text-cloud/60'
      }`}
    >
      <Text
        className={`text-xs font-bold ${
          (STATUS_STYLE[status] ?? 'text-cloud/60').split(' ').pop()
        }`}
      >
        {label}
      </Text>
    </View>
  );
}

export function EmptyState({ text }: { text: string }) {
  return (
    <View className="items-center justify-center py-16">
      <Text className="text-cloud/50 text-base">{text}</Text>
    </View>
  );
}
