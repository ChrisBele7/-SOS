import { View, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export function StarRating({
  value,
  onChange,
  size = 28,
  testID,
}: {
  value: number;
  onChange?: (v: number) => void;
  size?: number;
  testID?: string;
}) {
  return (
    <View className="flex-row" testID={testID}>
      {[1, 2, 3, 4, 5].map((i) => {
        const filled = i <= value;
        const star = (
          <Ionicons
            name={filled ? 'star' : 'star-outline'}
            size={size}
            color={filled ? '#F5A524' : '#4B5563'}
          />
        );
        if (!onChange) return <View key={i} className="mr-1">{star}</View>;
        return (
          <TouchableOpacity
            key={i}
            testID={`${testID ?? 'star'}-${i}`}
            onPress={() => onChange(i)}
            className="mr-1"
          >
            {star}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
