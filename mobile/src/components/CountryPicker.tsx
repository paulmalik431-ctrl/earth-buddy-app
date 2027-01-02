import { useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon } from '@/components/icons';
import { T } from '@/components/ui';
import { COUNTRIES, countryFlag, countryName } from '@/lib/countries';
import { useI18n } from '@/lib/i18n';
import { colors, fonts, radius } from '@/lib/theme';

/** A field that opens a searchable list of every country. Saves the ISO code. */
export function CountryPicker({ label, value, onChange }: { label: string; value: string | null; onChange: (code: string) => void }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? COUNTRIES.filter((c) => c.name.toLowerCase().includes(q) || c.code.toLowerCase() === q) : COUNTRIES;
  }, [query]);

  return (
    <View style={{ gap: 6 }}>
      <T v="label" style={{ color: colors.muted, fontSize: 13 }}>{label}</T>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value ? countryName(value) : t('setup.pickCountry')}`}
        testID="country-field"
        onPress={() => setOpen(true)}
        style={styles.field}
      >
        <T v="body" style={{ flex: 1, fontSize: 16, color: value ? colors.ink : colors.faint }}>
          {value ? `${countryFlag(value)}  ${countryName(value)}` : t('setup.pickCountry')}
        </T>
        <Icon.Chevron />
      </Pressable>

      <Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)} presentationStyle="pageSheet">
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.navy }}>
          <View style={styles.top}>
            <T v="h2" style={{ flex: 1 }}>{t('setup.pickCountry')}</T>
            <Pressable accessibilityRole="button" accessibilityLabel={t('common.close')} onPress={() => setOpen(false)} hitSlop={12}>
              <T v="label" style={{ color: colors.lime }}>{t('common.close')}</T>
            </Pressable>
          </View>
          <TextInput
            accessibilityLabel={t('setup.search')}
            placeholder={t('setup.search')}
            placeholderTextColor={colors.faint}
            value={query}
            onChangeText={setQuery}
            autoCorrect={false}
            style={styles.search}
          />
          <FlatList
            data={list}
            keyExtractor={(c) => c.code}
            keyboardShouldPersistTaps="handled"
            initialNumToRender={20}
            renderItem={({ item }) => (
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  onChange(item.code);
                  setOpen(false);
                  setQuery('');
                }}
                style={styles.row}
              >
                <T style={{ fontSize: 20 }}>{countryFlag(item.code)}</T>
                <T v="body" style={{ flex: 1 }}>{item.name}</T>
                {value === item.code ? <Icon.Check size={18} color={colors.lime} /> : null}
              </Pressable>
            )}
          />
        </SafeAreaView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    height: 52,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    backgroundColor: colors.raised,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
  },
  top: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 16 },
  search: {
    marginHorizontal: 20,
    marginBottom: 8,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.raised,
    color: colors.ink,
    paddingHorizontal: 14,
    fontFamily: fonts.body,
    fontSize: 16,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, minHeight: 52, borderBottomWidth: 1, borderBottomColor: colors.line },
});
