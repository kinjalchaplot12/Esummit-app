/**
 * Passes — /passes
 *   No pass:  tier cards (name, price, what's included) + "Get pass" (fake purchase for now)
 *   Has pass: PassCard (gradient, QR, holder, pass ID) + "Your pass includes"
 *
 * The pass is cached in AsyncStorage (passStore) and the QR is drawn on-device,
 * so it works offline. Brightness goes to full while the QR is on screen.
 */

import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { Button, Skeleton, TabScreen } from '../../src/components';
import { passTiers, summit } from '../../src/data/placeholder';
import type { PassTier } from '../../src/data/types';
import { PassCard } from '../../src/features/passes/PassCard';
import { PassIncludes } from '../../src/features/passes/PassIncludes';
import { useMaxBrightness } from '../../src/features/passes/useMaxBrightness';
import { formatPrice } from '../../src/lib/format';
import { selectUser, useAuthStore } from '../../src/store/authStore';
import {
  selectPass,
  selectPassHydrated,
  selectPurchasing,
  usePassStore,
} from '../../src/store/passStore';
import { colors, fontFamily, fontSize, radius, spacing } from '../../src/theme';

export default function PassesScreen(): React.JSX.Element {
  const pass = usePassStore(selectPass);
  const hydrated = usePassStore(selectPassHydrated);
  const hydrate = usePassStore((s) => s.hydrate);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  useMaxBrightness(pass !== null);

  return (
    <TabScreen contentStyle={styles.content}>
      <Text style={styles.title} accessibilityRole="header">
        {pass ? 'My Pass' : 'Passes'}
      </Text>

      {!hydrated ? (
        <View style={styles.loading} accessible accessibilityLabel="Loading passes" accessibilityRole="progressbar">
          <Skeleton height={220} borderRadius={radius.card} />
          <Skeleton height={220} borderRadius={radius.card} />
        </View>
      ) : pass ? (
        <>
          <PassCard pass={pass} summitName={summit.name} />
          <PassIncludes items={pass.includes} />
        </>
      ) : (
        <TierList />
      )}
    </TabScreen>
  );
}

function TierList() {
  const user = useAuthStore(selectUser);
  const purchasing = usePassStore(selectPurchasing);
  const purchase = usePassStore((s) => s.purchase);
  const [buyingId, setBuyingId] = useState<string | null>(null);

  const buy = (tier: PassTier) => {
    setBuyingId(tier.id);
    void purchase(tier, user?.name ?? 'Guest Attendee').finally(() => setBuyingId(null));
  };

  return (
    <>
      <Text style={styles.subtitle}>Pick a pass to get into the summit.</Text>
      {passTiers.map((t) => (
        <View key={t.id} style={styles.tier}>
          <View style={styles.tierTop}>
            <Text style={styles.tierName}>{t.name}</Text>
            <Text style={styles.price}>{formatPrice(t.price)}</Text>
          </View>
          {t.includes.map((line) => (
            <View key={line} style={styles.include}>
              <Check size={16} color={colors.accent} strokeWidth={2.5} />
              <Text style={styles.includeText}>{line}</Text>
            </View>
          ))}
          <Button
            label="Get pass"
            accessibilityLabel={`Get ${t.name}, ${formatPrice(t.price)}`}
            onPress={() => buy(t)}
            loading={buyingId === t.id}
            disabled={purchasing && buyingId !== t.id}
            fullWidth
            style={styles.cta}
          />
        </View>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing['4'] },
  title: { fontFamily: fontFamily.heading, fontSize: fontSize['3xl'], color: colors.text },
  subtitle: { fontFamily: fontFamily.body, fontSize: fontSize.base, color: colors.textMuted, marginTop: -spacing['2'] },
  loading: { gap: spacing['4'] },
  tier: {
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
    borderWidth: 1,
    borderRadius: radius.card,
    padding: spacing['5'],
    gap: spacing['2'],
  },
  tierTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: spacing['1'] },
  tierName: { flex: 1, fontFamily: fontFamily.heading, fontSize: fontSize.xl, color: colors.text },
  price: { fontFamily: fontFamily.heading, fontSize: fontSize.xl, color: colors.accent },
  include: { flexDirection: 'row', alignItems: 'center', gap: spacing['2'] },
  includeText: { flex: 1, fontFamily: fontFamily.body, fontSize: fontSize.base, color: colors.textMuted },
  cta: { marginTop: spacing['3'] },
});
