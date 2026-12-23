import { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '@/lib/theme';

export function QuickAction({
  label,
  icon,
  onPress,
  primary,
}: {
  label: string;
  icon: ReactNode;
  onPress: () => void;
  primary?: boolean;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={styles.wrap}>
      <View style={[styles.tile, primary && { backgroundColor: colors.lime }]}>{icon}</View>
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', gap: 6 },
  tile: {
    width: 52,
    height: 52,
    borderRadius: 999,
    backgroundColor: colors.raised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { ...fonts.body, fontSize: 13, color: colors.ink },
});
