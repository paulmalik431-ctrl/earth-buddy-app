import { View } from 'react-native';
import { Card, Screen, T } from '@/components/ui';
import { colors } from '@/lib/theme';

// Market (escrow trades of verified waste) and Pay with your face are the
// next releases, as in the ECO App redesign. This tab says so plainly.
export default function Market() {
  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <T v="title" style={{ flex: 1 }}>Market</T>
        <View style={{ borderWidth: 1, borderColor: colors.danger, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 }}>
          <T v="mono" style={{ fontSize: 11, color: colors.danger }}>NEXT</T>
        </View>
      </View>
      <T v="body" style={{ color: colors.muted }}>
        Soon you will be able to sell verified waste to businesses, with your ECOIN held safely until the buyer confirms delivery.
      </T>
      <Card style={{ padding: 16, gap: 8 }}>
        <T v="label">Coming next</T>
        <T v="caption" style={{ fontSize: 13 }}>• Sell verified plastic and other waste to recyclers</T>
        <T v="caption" style={{ fontSize: 13 }}>• Payment held in escrow until delivery</T>
        <T v="caption" style={{ fontSize: 13 }}>• Pay at shops with ECOIN, with a PIN as backup</T>
      </Card>
    </Screen>
  );
}
