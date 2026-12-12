/**
 * Passes — /passes (mobile-app-guide.md §7, mobile-api-v1.md §12.5–12.6)
 *   Has an active pass (GET /users/me/passes): PassCard with the QR from `qrCodeData`
 *     + "Your pass includes".
 *   Otherwise the catalog (GET /passes):
 *     - no passes on the website yet → "Coming Soon" in the middle of the screen
 *     - passes → one card each (name, price, days, perks) with the §12.5 button:
 *       "You have this pass" / "On sale soon" / "Buy on website" / "Sold out".
 *   Passes are never sold in the app: "Buy on website" opens the website.
 *   Pull-to-refresh reloads both.
 */

import React, { useCallback } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { Check, Ticket } from 'lucide-react-native';
import { Button, ErrorState, Skeleton, TabScreen } from '../../src/components';
import { summit } from '../../src/data/placeholder';
import { useMyPassesQuery, usePassCatalogQuery } from '../../src/data/queries';
import { PassCard } from '../../src/features/passes/PassCard';
import { PassIncludes } from '../../src/features/passes/PassIncludes';
import { useMaxBrightness } from '../../src/features/passes/useMaxBrightness';
import { formatPrice } from '../../src/lib/format';
import type { MyPass, PassCatalog, PassCatalogItem } from '../../src/lib/schemas';
import { usePullToRefresh } from '../../src/lib/usePullToRefresh';
import { selectUser, useAuthStore } from '../../src/store/authStore';
import { colors, fontFamily, fontSize, radius, spacing } from '../../src/theme';

export default function PassesScreen(): React.JSX.Element {
  const user = useAuthStore(selectUser);
  const catalog = usePassCatalogQuery();
  const mine = useMyPassesQuery();

  const active = (mine.data?.passes ?? []).filter(
    (p): p is MyPass & { qrCodeData: string } => p.status === 'ACTIVE' && !!p.qrCodeData,
  );
  useMaxBrightness(active.length > 0);

  const { refetch: refetchCatalog } = catalog;
  const { refetch: refetchMine } = mine;
  const refetch = useCallback(
    () => Promise.all([refetchCatalog(), user ? refetchMine() : null]),
    [refetchCatalog, refetchMine, user],
  );
  const { refreshing, onRefresh } = usePullToRefresh(refetch);

  let body: React.ReactNode;
  if (active.length > 0) {
    body = active.map((p) => (
      <View key={p.id} style={styles.mine}>
        <PassCard
          summitName={summit.name}
          tierName={p.type.name}
          holderName={user?.name ?? ''}
          passCode={p.passCode}
          qrValue={p.qrCodeData}
        />
        <PassIncludes items={p.type.features} />
      </View>
    ));
  } else if (catalog.isPending) {
    body = (
      <View style={styles.list} accessible accessibilityLabel="Loading passes" accessibilityRole="progressbar">
        <Skeleton height={220} borderRadius={radius.card} />
        <Skeleton height={220} borderRadius={radius.card} />
      </View>
    );
  } else if (catalog.isError) {
    body = <ErrorState title="Could not load passes" onRetry={() => void refetchCatalog()} />;
  } else if (catalog.data.passes.length === 0) {
    body = <ComingSoon />;
  } else {
    body = <Catalog catalog={catalog.data} />;
  }

  return (
    <TabScreen contentStyle={styles.content} refreshing={refreshing} onRefresh={onRefresh}>
      <Text style={styles.title} accessibilityRole="header">
        {active.length > 0 ? 'My Pass' : 'Passes'}
      </Text>
      {body}
    </TabScreen>
  );
}

// ─── Coming soon (no passes on the website yet) ───────────────────────────────

function ComingSoon() {
  return (
    <View style={styles.comingSoon} accessible accessibilityLabel="Passes coming soon">
      <View style={styles.comingIcon}>
        <Ticket size={32} color={colors.onPrimary} strokeWidth={2} />
      </View>
      <Text style={styles.comingTitle}>Coming Soon</Text>
      <Text style={styles.comingText}>E-Summit ’27 passes will be available here soon.</Text>
    </View>
  );
}

// ─── Catalog ──────────────────────────────────────────────────────────────────

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** India date "2027-01-16" → "Day 1 · 16 Jan" for summit days, else "16 Jan". */
function dayLabel(date: string): string {
  const short = `${Number(date.slice(8, 10))} ${MONTHS[Number(date.slice(5, 7)) - 1] ?? ''}`.trim();
  const day = summit.days.find((d) => d.date === date);
  return day ? `${day.label} · ${short}` : short;
}

function Catalog({ catalog }: { catalog: PassCatalog }) {
  return (
    <>
      <Text style={styles.subtitle}>Passes are bought on the website and show up here right after.</Text>
      <View style={styles.list}>
        {catalog.passes.map((p) => (
          <PassTierCard key={p.id} pass={p} checkoutEnabled={catalog.checkoutEnabled} buyUrl={catalog.buyUrl} />
        ))}
      </View>
    </>
  );
}

function PassTierCard({
  pass,
  checkoutEnabled,
  buyUrl,
}: {
  pass: PassCatalogItem;
  checkoutEnabled: boolean;
  buyUrl: string;
}) {
  const price = formatPrice(pass.priceInPaise / 100);

  // §12.5 button order.
  let button: { label: string; onPress?: () => void };
  if (pass.owned) button = { label: 'You have this pass' };
  else if (!checkoutEnabled) button = { label: 'On sale soon' };
  else if (pass.available)
    button = { label: 'Buy on website', onPress: () => void Linking.openURL(buyUrl).catch(() => undefined) };
  else button = { label: pass.status === 'SOLD_OUT' ? 'Sold out' : 'Not available right now' };

  return (
    <View style={styles.tier}>
      <View style={styles.tierTop}>
        <Text style={styles.tierName}>{pass.name}</Text>
        <Text style={styles.price}>
          {price}
          {pass.pricing === 'PER_TEAM' && pass.priceInPaise > 0 ? <Text style={styles.per}> / team</Text> : null}
        </Text>
      </View>
      {pass.validDays.length > 0 ? (
        <Text style={styles.days}>{pass.validDays.map(dayLabel).join('  ·  ')}</Text>
      ) : null}
      {pass.description ? <Text style={styles.description}>{pass.description}</Text> : null}
      {pass.features.map((line) => (
        <View key={line} style={styles.include}>
          <Check size={16} color={colors.accent} strokeWidth={2.5} />
          <Text style={styles.includeText}>{line}</Text>
        </View>
      ))}
      <Button
        label={button.label}
        accessibilityLabel={`${pass.name}, ${price}. ${button.label}`}
        onPress={button.onPress ?? (() => undefined)}
        disabled={!button.onPress}
        fullWidth
        style={styles.cta}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing['4'], flexGrow: 1 },
  title: { fontFamily: fontFamily.heading, fontSize: fontSize['3xl'], color: colors.text },
  subtitle: { fontFamily: fontFamily.body, fontSize: fontSize.base, color: colors.textMuted, marginTop: -spacing['2'] },
  list: { gap: spacing['4'] },
  mine: { gap: spacing['4'] },
  comingSoon: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing['3'], paddingBottom: spacing['10'] },
  comingIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing['2'],
  },
  comingTitle: { fontFamily: fontFamily.heading, fontSize: fontSize['3xl'], color: colors.text },
  comingText: { fontFamily: fontFamily.body, fontSize: fontSize.base, color: colors.textMuted, textAlign: 'center' },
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
  per: { fontFamily: fontFamily.body, fontSize: fontSize.sm, color: colors.textMuted },
  days: { fontFamily: fontFamily.bodySemiBold, fontSize: fontSize.sm, color: colors.text },
  description: { fontFamily: fontFamily.body, fontSize: fontSize.sm, color: colors.textMuted },
  include: { flexDirection: 'row', alignItems: 'center', gap: spacing['2'] },
  includeText: { flex: 1, fontFamily: fontFamily.body, fontSize: fontSize.base, color: colors.textMuted },
  cta: { marginTop: spacing['3'] },
});
