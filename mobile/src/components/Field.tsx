import { StyleSheet, TextInput, TextInputProps, View } from 'react-native';
import { T } from '@/components/ui';
import { colors, fonts, radius } from '@/lib/theme';

export function Field({ label, ...input }: TextInputProps & { label: string }) {
  return (
    <View style={{ gap: 6 }}>
      <T v="label" style={{ color: colors.muted, fontSize: 13 }}>{label}</T>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.lineStrong}
        style={styles.input}
        {...input}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  input: {
    height: 52,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    backgroundColor: colors.raised,
    color: colors.ink,
    paddingHorizontal: 14,
    fontFamily: fonts.body,
    fontSize: 16,
  },
});
