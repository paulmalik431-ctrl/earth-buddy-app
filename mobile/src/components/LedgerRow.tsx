import { Icon } from '@/components/icons';
import { Row, T } from '@/components/ui';
import { ecoin, shortDate } from '@/lib/format';
import { useI18n } from '@/lib/i18n';
import { ledgerAmount, ledgerKey, ledgerKind, type LedgerEntry, type LedgerKind } from '@/lib/ledger';
import { colors } from '@/lib/theme';

const icon = (kind: LedgerKind) =>
  kind === 'daily' ? (
    <Icon.Clock size={18} />
  ) : kind === 'tree' ? (
    <Icon.Sprout size={18} />
  ) : kind === 'followup' ? (
    <Icon.Check size={18} color={colors.lime} />
  ) : kind === 'referral' ? (
    <Icon.Community size={18} color={colors.lime} />
  ) : kind === 'streak' ? (
    <Icon.Flame size={18} active />
  ) : (
    <Icon.Leaf size={18} />
  );

/** One line of wallet activity: what it was, when, and the amount in or out. */
export function LedgerRow({ entry, last }: { entry: LedgerEntry; last?: boolean }) {
  const { t } = useI18n();
  const amount = ledgerAmount(entry);
  return (
    <Row
      icon={icon(ledgerKind(entry))}
      title={t(ledgerKey(entry))}
      subtitle={shortDate(entry.created_at)}
      right={
        <T v="num" style={{ color: amount >= 0 ? colors.lime : colors.ink }}>
          {amount >= 0 ? '+' : '−'}
          {ecoin(Math.abs(amount))}
        </T>
      }
      last={last}
    />
  );
}
