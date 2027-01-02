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
import { useRouter } from 'expo-router';
import { Icon } from '@/components/icons';
import { colors, fonts, radius, tabular } from '@/lib/theme';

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

type Variant = 'display' | 'title' | 'h2' | 'heading' | 'body' | 'caption' | 'label' | 'num' | 'numLarge';

const variantStyle: Record<Variant, object> = {
  display: { fontFamily: fonts.display, fontSize: 34, lineHeight: 40, color: colors.ink, letterSpacing: -0.5 },
  title: { fontFamily: fonts.display, fontSize: 26, lineHeight: 32, color: colors.ink, letterSpacing: -0.3 },
  h2: { fontFamily: fonts.displayBold, fontSize: 19, lineHeight: 25, color: colors.ink },
  heading: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.ink },
  body: { fontFamily: fonts.body, fontSize: 15, color: colors.ink, lineHeight: 22 },
  caption: { fontFamily: fonts.body, fontSize: 13, color: colors.muted, lineHeight: 18 },
  label: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.ink },
  // Numbers use the display face with fixed-width digits, so a running total never jitters.
  num: { fontFamily: fonts.displaySemi, fontSize: 14, color: colors.ink, ...tabular },
  numLarge: { fontFamily: fonts.display, fontSize: 44, lineHeight: 50, color: colors.ink, letterSpacing: -1, ...tabular },
};

export function T({ v = 'body', style, ...rest }: TextProps & { v?: Variant }) {
  return <Text {...rest} style={[variantStyle[v], style]} />;
}

export function Card({
  children,
  style,
  tone = 'raised',
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  tone?: 'raised' | 'forest';
}) {
  return <View style={[styles.card, tone === 'forest' && styles.forest, style]}>{children}</View>;
}

export function Button({
  label,
  onPress,
  kind = 'primary',
  loading,
  disabled,
  accessibilityLabel,
  testID,
  small,
}: {
  testID?: string;
  small?: boolean;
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
      testID={testID}
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.button,
        primary && { backgroundColor: colors.lime },
        kind === 'outline' && { borderWidth: 1, borderColor: colors.lineStrong },
        kind === 'text' && { height: 40 },
        small && { height: 40, paddingHorizontal: 16 },
        (pressed || disabled) && { opacity: 0.6 },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={primary ? colors.navy : colors.ink} />
      ) : (
        <Text
          style={{
            fontFamily: kind === 'text' ? fonts.bodyBold : fonts.displayBold,
            fontSize: kind === 'text' || small ? 14 : 16,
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
      <Text style={{ fontFamily: fonts.bodyBold, fontSize: 11, color: c }}>{t(STATUS_KEYS[status])}</Text>
    </View>
  );
}

export function Row({
  title,
  subtitle,
  right,
  onPress,
  last,
  icon,
  chevron,
}: {
  title: string;
  subtitle?: string;
  right?: ReactNode;
  onPress?: () => void;
  last?: boolean;
  /** A small picture of what the row is, shown in a round badge. */
  icon?: ReactNode;
  chevron?: boolean;
}) {
  const content = (
    <View style={[styles.row, !last && styles.rowDivider]}>
      {icon ? <View style={styles.rowIcon}>{icon}</View> : null}
      <View style={{ flex: 1 }}>
        <T v="label">{title}</T>
        {subtitle ? <T v="caption" style={{ fontSize: 12 }}>{subtitle}</T> : null}
      </View>
      {right}
      {chevron ? <Icon.Chevron color={colors.faint} /> : null}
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

/** Screen title with a back arrow for screens opened on top of the tabs. */
export function Header({ title, right }: { title: string; right?: ReactNode }) {
  const router = useRouter();
  const { t } = useI18n();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 40 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('common.back')}
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        hitSlop={12}
        style={styles.back}
      >
        <Icon.Back color={colors.ink} />
      </Pressable>
      <T v="title" style={{ flex: 1 }} numberOfLines={1}>
        {title}
      </T>
      {right}
    </View>
  );
}

/** A quiet placeholder with the size of what is loading, so nothing jumps when it arrives. */
export function Skeleton({ width, height, style }: { width: number | `${number}%`; height: number; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ width, height, borderRadius: 8, backgroundColor: colors.raised }, style]} />;
}

const AVATAR_TONES = ['#0f3a33', '#12304a', '#2a2f1a', '#33241a', '#1d2b3f'];

/** A person, shown as their initial. The lime ring means they have been active today. */
export function Avatar({ name, size = 44, active }: { name: string; size?: number; active?: boolean }) {
  const letter = (name.trim()[0] ?? '?').toUpperCase();
  const tone = AVATAR_TONES[letter.charCodeAt(0) % AVATAR_TONES.length];
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: 999,
        padding: active === undefined ? 0 : 3,
        borderWidth: active === undefined ? 0 : 2,
        borderColor: active ? colors.lime : colors.line,
      }}
    >
      <View style={{ flex: 1, borderRadius: 999, backgroundColor: tone, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontFamily: fonts.displayBold, fontSize: size * 0.36, color: colors.ink }}>{letter}</Text>
      </View>
    </View>
  );
}

/** Two or three choices side by side, one selected. */
export function Segmented<V extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: V; label: string }[];
  value: V;
  onChange: (v: V) => void;
}) {
  return (
    <View style={styles.segments} accessibilityRole="tablist">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(o.value)}
            style={[styles.segment, on && { backgroundColor: colors.lime }]}
          >
            <Text style={{ fontFamily: fonts.bodyBold, fontSize: 13, color: on ? colors.navy : colors.muted }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.navy },
  padded: { paddingHorizontal: 16, paddingTop: 12 },
  card: { backgroundColor: colors.raised, borderRadius: radius.lg, overflow: 'hidden' },
  forest: { backgroundColor: colors.forest, borderWidth: 1, borderColor: colors.forestLine, borderRadius: radius.xl },
  button: {
    height: 52,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  pill: { borderWidth: 1, borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 14 },
  rowDivider: { borderBottomWidth: 1, borderBottomColor: colors.line },
  rowIcon: { width: 36, height: 36, borderRadius: 999, backgroundColor: colors.navy, alignItems: 'center', justifyContent: 'center' },
  back: { width: 36, height: 36, borderRadius: 999, backgroundColor: colors.raised, alignItems: 'center', justifyContent: 'center' },
  segments: { flexDirection: 'row', backgroundColor: colors.raised, borderRadius: radius.pill, padding: 4, gap: 4 },
  segment: { flex: 1, height: 34, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
});
