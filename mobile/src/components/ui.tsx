import { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextProps,
  View,
  ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useI18n } from '@/lib/i18n';
import { colors, fonts, radius } from '@/lib/theme';

export function Screen({
  children,
  scroll = true,
  padded = true,
}: {
  children: ReactNode;
  scroll?: boolean;
  padded?: boolean;
}) {
  const inner = <View style={[padded && styles.padded, { gap: 20 }]}>{children}</View>;
  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      {scroll ? (
        <ScrollView contentContainerStyle={{ paddingBottom: 120 }} showsVerticalScrollIndicator={false}>
          {inner}
        </ScrollView>
      ) : (
        inner
      )}
    </SafeAreaView>
  );
}

type Variant = 'title' | 'heading' | 'body' | 'caption' | 'label' | 'mono' | 'monoLarge' | 'eyebrow';

const variantStyle: Record<Variant, object> = {
  title: { ...fonts.display, fontSize: 24, color: colors.ink },
  heading: { ...fonts.bodyBold, fontSize: 17, color: colors.ink },
  body: { ...fonts.body, fontSize: 15, color: colors.ink, lineHeight: 20 },
  caption: { ...fonts.body, fontSize: 13, color: colors.muted, lineHeight: 18 },
  label: { ...fonts.bodyBold, fontSize: 15, color: colors.ink },
  mono: { ...fonts.mono, fontSize: 15, color: colors.ink },
  monoLarge: { ...fonts.display, fontVariant: ['tabular-nums'], fontSize: 34, color: colors.ink, lineHeight: 40 },
  eyebrow: { ...fonts.body, fontSize: 13, color: colors.muted },
};

export function T({ v = 'body', style, ...rest }: TextProps & { v?: Variant }) {
  return <Text {...rest} style={[variantStyle[v], style]} />;
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Button({
  label,
  onPress,
  kind = 'primary',
  loading,
  disabled,
  accessibilityLabel,
}: {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'outline' | 'text';
  loading?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
}) {
  const primary = kind === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.button,
        primary && { backgroundColor: colors.lime },
        kind === 'outline' && { borderWidth: 1, borderColor: colors.lineStrong },
        kind === 'text' && { height: 40 },
        (pressed || disabled) && { opacity: 0.6 },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={primary ? colors.navy : colors.ink} />
      ) : (
        <Text
          style={{
            ...fonts.bodyBold,
            fontSize: 15,
            color: primary ? colors.navy : kind === 'text' ? colors.lime : colors.ink,
          }}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}

const STATUS_KEYS = {
  Pending: 'status.pending',
  Verified: 'status.verified',
  Paid: 'status.paid',
  Rejected: 'status.rejected',
  Running: 'status.running',
  Done: 'status.done',
} as const;

export function StatusPill({ status }: { status: keyof typeof STATUS_KEYS }) {
  const { t } = useI18n();
  const c =
    status === 'Pending' ? colors.warning : status === 'Rejected' ? colors.danger : colors.success;
  return (
    <View style={[styles.pill, { borderColor: c }]}>
      <Text style={{ ...fonts.bodyBold, fontSize: 11, color: c }}>{t(STATUS_KEYS[status])}</Text>
    </View>
  );
}

export function Row({
  title,
  subtitle,
  right,
  onPress,
  last,
}: {
  title: string;
  subtitle?: string;
  right?: ReactNode;
  onPress?: () => void;
  last?: boolean;
}) {
  const content = (
    <View style={[styles.row, !last && styles.rowDivider]}>
      <View style={{ flex: 1 }}>
        <T v="label">{title}</T>
        {subtitle ? <T v="caption">{subtitle}</T> : null}
      </View>
      {right}
    </View>
  );
  return onPress ? (
    <Pressable accessibilityRole="button" onPress={onPress}>
      {content}
    </Pressable>
  ) : (
    content
  );
}

export function SectionHeader({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', marginBottom: 8 }}>
      <T v="heading" style={{ flex: 1 }}>
        {title}
      </T>
      {action ? (
        <Pressable accessibilityRole="button" onPress={onAction} hitSlop={12}>
          <T v="label" style={{ color: colors.lime, fontSize: 13 }}>
            {action}
          </T>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.navy },
  padded: { paddingHorizontal: 16, paddingTop: 12 },
  card: { backgroundColor: colors.raised, borderRadius: radius.lg, overflow: 'hidden' },
  button: {
    height: 44,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  pill: { borderWidth: 1, borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 14 },
  rowDivider: { borderBottomWidth: 1, borderBottomColor: colors.line },
});
