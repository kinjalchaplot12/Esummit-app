/**
 * Passes — /passes (mobile-app-guide.md §7, mobile-api-v1.md §12.5–12.6)
 *   Has an active pass (GET /users/me/passes): PassCard (name, days, pass code) + "Your pass
 *     includes". Since 1.19.0 the gate scans the account's entry QR, so `qrCodeData` is
 *     never shown; the ticket's stub opens the entry QR.
 *   Otherwise the catalog (GET /passes):
 *     - no passes on the website yet → "Passes go on sale soon" in the middle of the screen
 *     - passes → one card each (name, days, price, perks) with the §12.5 button:
 *       "You have this pass" / "On sale soon" / "Buy on website" / "Sold out".
 *   Passes are never sold in the app: "Buy on website" opens the website in the in-app browser;
 *   when it closes, My passes, the catalog and the hostel bed reload (openBuyPage.ts).
 *   Hostel bed (GET /users/me/accommodation, §12.7): a card under the passes when booked.
 *   The tier whose name mentions stay / accommodation is highlighted ("Includes stay").
 *   Pull-to-refresh reloads both.
 */

import React, { useCallback, useId } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, Line, Path, Pattern } from 'react-native-svg';
import { Check, ExternalLink } from 'lucide-react-native';
import {
  ErrorState,
  JAALI_PATH,
  JAALI_TILE,
  Skeleton,
  SoftButton,
  TabScreen,
  TactileButton,
  TitleBar,
} from '../../src/components';
import { summit } from '../../src/data/placeholder';
import { useQueryClient } from '@tanstack/react-query';
import { useAccommodationQuery, useMyPassesQuery, usePassCatalogQuery } from '../../src/data/queries';
import { HostelCard } from '../../src/features/passes/HostelCard';
import { openBuyPage } from '../../src/features/passes/openBuyPage';
import { PassCard } from '../../src/features/passes/PassCard';
import { PassIncludes } from '../../src/features/passes/PassIncludes';
import { dayCountLabel, validDaysLabel } from '../../src/features/passes/validDays';
import { formatPrice } from '../../src/lib/format';
import type { PassCatalog, PassCatalogItem } from '../../src/lib/schemas';
import { usePullToRefresh } from '../../src/lib/usePullToRefresh';
import { selectUser, useAuthStore } from '../../src/store/authStore';
import { colors, fontFamily, iconStroke, radius, registrationCard, spacing, typography } from '../../src/theme';

export default function PassesScreen(): React.JSX.Element {
  const user = useAuthStore(selectUser);
  const catalog = usePassCatalogQuery();
  const mine = useMyPassesQuery();
  const hostel = useAccommodationQuery();

  const active = (mine.data?.passes ?? []).filter((p) => p.status === 'ACTIVE');

  const { refetch: refetchCatalog } = catalog;
  const { refetch: refetchMine } = mine;
  const { refetch: refetchHostel } = hostel;
  const refetch = useCallback(
    () => Promise.all([refetchCatalog(), user ? refetchMine() : null, user ? refetchHostel() : null]),
    [refetchCatalog, refetchMine, refetchHostel, user],
  );
  const { refreshing, onRefresh } = usePullToRefresh(refetch);

  let body: React.ReactNode;
  if (active.length > 0) {
    body = active.map((p) => (
      <View key={p.id} style={styles.mine}>
        <PassCard
          summitName={summit.name}
          venue={summit.venue}
          tierName={p.type.name}
          holderName={user?.name ?? ''}
          passCode={p.passCode}
          valid={validDaysLabel(p.validDays) ?? dayCountLabel(summit.days.length)}
        />
        <PassIncludes items={p.type.features} />
      </View>
    ));
  } else if (catalog.isPending) {
    body = (
      <View style={styles.list} accessible accessibilityLabel="Loading passes" accessibilityRole="progressbar">
        <Skeleton height={260} borderRadius={22} />
        <Skeleton height={260} borderRadius={22} />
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
    <TabScreen
      header={<TitleBar title={active.length > 0 ? 'My pass' : 'Passes'} />}
      contentStyle={styles.content}
      refreshing={refreshing}
      onRefresh={onRefresh}
    >
      {body}
      {hostel.data ? (
        <View style={styles.hostel}>
          <HostelCard booking={hostel.data} />
        </View>
      ) : null}
    </TabScreen>
  );
}

// ─── Coming soon (no passes on the website yet) ───────────────────────────────

const T_W = 200;
const T_H = 124;
const T_R = 18;
const T_N = 14;
/** Ticket outline with a half-circle notch cut into each side. */
const TICKET_PATH = [
  `M${T_R} 1 H${T_W - T_R}`,
  `A${T_R - 1} ${T_R - 1} 0 0 1 ${T_W - 1} ${T_R}`,
  `V${T_H / 2 - T_N}`,
  `A${T_N} ${T_N} 0 0 0 ${T_W - 1} ${T_H / 2 + T_N}`,
  `V${T_H - T_R}`,
  `A${T_R - 1} ${T_R - 1} 0 0 1 ${T_W - T_R} ${T_H - 1}`,
  `H${T_R}`,
  `A${T_R - 1} ${T_R - 1} 0 0 1 1 ${T_H - T_R}`,
  `V${T_H / 2 + T_N}`,
  `A${T_N} ${T_N} 0 0 0 1 ${T_H / 2 - T_N}`,
  `V${T_R}`,
  `A${T_R - 1} ${T_R - 1} 0 0 1 ${T_R} 1 Z`,
].join(' ');

function ComingSoon() {
  const id = useId().replace(/:/g, '');
  return (
    <View style={styles.comingSoon} accessible accessibilityLabel="Passes go on sale soon">
      <Svg width={T_W} height={T_H} style={styles.ticketArt}>
        <Defs>
          <Pattern id={`j${id}`} width={JAALI_TILE} height={JAALI_TILE} patternUnits="userSpaceOnUse">
            <Path d={JAALI_PATH} stroke={colors.accent} strokeWidth={1} fill="none" opacity={0.12} />
          </Pattern>
        </Defs>
        <Path d={TICKET_PATH} fill={`url(#j${id})`} />
        <Path d={TICKET_PATH} fill="none" stroke={colors.accent} strokeOpacity={0.4} strokeWidth={1.5} />
        <Line
          x1={T_N + 6}
          y1={T_H / 2}
          x2={T_W - T_N - 6}
          y2={T_H / 2}
          stroke={colors.accent}
          strokeOpacity={0.4}
          strokeWidth={1}
          strokeDasharray="5 5"
        />
      </Svg>
      <Text maxFontSizeMultiplier={1.3} style={styles.comingTitle}>Passes go on sale soon</Text>
      <Text style={styles.comingText}>We'll let you know when they're live on the website.</Text>
    </View>
  );
}

// ─── Catalog ──────────────────────────────────────────────────────────────────

/** The tier that includes accommodation gets the highlight (none if no name matches). */
const isStayTier = (name: string) => /stay|accommodation/i.test(name);

function Catalog({ catalog }: { catalog: PassCatalog }) {
  const highlightId = catalog.passes.find((p) => isStayTier(p.name))?.id ?? null;
  return (
    <>
      <Text style={styles.intro}>Passes are bought on the website and show up here right after.</Text>
      <View style={styles.list}>
        {catalog.passes.map((p) => (
          <PassTierCard
            key={p.id}
            pass={p}
            highlighted={p.id === highlightId}
            checkoutEnabled={catalog.checkoutEnabled}
            buyUrl={catalog.buyUrl}
          />
        ))}
      </View>
    </>
  );
}

function PassTierCard({
  pass,
  highlighted,
  checkoutEnabled,
  buyUrl,
}: {
  pass: PassCatalogItem;
  highlighted: boolean;
  checkoutEnabled: boolean;
  buyUrl: string;
}) {
  const price = formatPrice(pass.priceInPaise / 100);
  const per = pass.priceInPaise > 0 ? (pass.pricing === 'PER_TEAM' ? 'per team' : 'per person') : null;
  const days = validDaysLabel(pass.validDays);
  const queryClient = useQueryClient();

  // §12.5 button order.
  let button: { label: string; onPress?: () => void; owned?: boolean };
  if (pass.owned) button = { label: 'You have this pass', owned: true };
  else if (!checkoutEnabled) button = { label: 'On sale soon' };
  else if (pass.available)
    button = { label: 'Buy on website', onPress: () => void openBuyPage(buyUrl, queryClient) };
  else button = { label: pass.status === 'SOLD_OUT' ? 'Sold out' : 'Not available right now' };

  const a11y = `${pass.name}, ${price}${per ? ` ${per}` : ''}. ${button.label}`;

  return (
    <View style={[styles.tier, highlighted && styles.tierHighlighted]}>
      <View style={styles.tierHead}>
        <Text style={styles.tierName}>{pass.name}</Text>
        {highlighted ? (
          <View style={styles.stayChip}>
            <Text style={styles.stayChipText}>Includes stay</Text>
          </View>
        ) : null}
      </View>
      {days ? (
        <Text style={styles.secondary}>
          {dayCountLabel(pass.validDays.length)}, {days}
        </Text>
      ) : null}
      {pass.description ? <Text style={styles.secondary}>{pass.description}</Text> : null}

      <View style={styles.priceRow}>
        <Text maxFontSizeMultiplier={1.3} style={styles.price}>{price}</Text>
        {per ? <Text style={styles.per}>{per}</Text> : null}
      </View>

      {pass.features.length > 0 ? (
        <View style={styles.perks}>
          {pass.features.map((line) => (
            <View key={line} style={styles.perk}>
              <Check size={18} color={colors.accent} strokeWidth={iconStroke} />
              <Text style={styles.perkText}>{line}</Text>
            </View>
          ))}
        </View>
      ) : null}

      <View style={styles.cta}>
        {button.owned ? (
          <View style={styles.owned} accessible accessibilityLabel={a11y}>
            <Check size={18} color={colors.accent} strokeWidth={iconStroke} />
            <Text style={styles.ownedText}>{button.label}</Text>
          </View>
        ) : button.onPress && highlighted ? (
          <TactileButton
            label={button.label}
            onPress={button.onPress}
            size="lg"
            fullWidth
            accessibilityLabel={a11y}
            rightIcon={<ExternalLink size={18} color={colors.text} strokeWidth={iconStroke} />}
          />
        ) : button.onPress ? (
          <SoftButton
            label={button.label}
            onPress={button.onPress}
            trailingIcon={ExternalLink}
            fullWidth
            accessibilityLabel={a11y}
          />
        ) : (
          <SoftButton label={button.label} onPress={() => undefined} disabled fullWidth accessibilityLabel={a11y} />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hostel: { marginTop: spacing['5'] },
  content: { gap: spacing['4'], flexGrow: 1 },
  intro: { fontFamily: fontFamily.body, fontSize: 14, lineHeight: 20, color: colors.textSecondary },
  list: { gap: spacing['4'] },
  mine: { gap: 28 },

  comingSoon: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing['2'], paddingBottom: spacing['10'] },
  ticketArt: { marginBottom: spacing['5'] },
  comingTitle: { ...typography.sectionTitle, fontSize: 28, lineHeight: 30, color: colors.text, textAlign: 'center' },
  comingText: { fontFamily: fontFamily.body, fontSize: 14, lineHeight: 20, color: colors.textSecondary, textAlign: 'center' },

  tier: { backgroundColor: colors.surface, borderRadius: 22, padding: 18, gap: spacing['2'] },
  tierHighlighted: { borderWidth: 1, borderColor: registrationCard.ring },
  tierHead: { flexDirection: 'row', alignItems: 'center', gap: spacing['2'], flexWrap: 'wrap' },
  tierName: { flexShrink: 1, fontFamily: fontFamily.bodyBold, fontSize: 17, color: colors.text },
  stayChip: { borderRadius: radius.chip, backgroundColor: colors.surfaceRaised, paddingVertical: 3, paddingHorizontal: 8 },
  stayChipText: { fontFamily: fontFamily.bodySemiBold, fontSize: 12, color: colors.accent },
  secondary: { fontFamily: fontFamily.body, fontSize: 13.5, lineHeight: 19, color: colors.textSecondary },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: spacing['2'], marginTop: spacing['2'] },
  price: { ...typography.price, color: colors.accentText },
  per: { fontFamily: fontFamily.bodyMedium, fontSize: 13, color: colors.textTertiary },
  perks: { gap: spacing['2'], marginTop: spacing['1'] },
  perk: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  perkText: { flex: 1, fontFamily: fontFamily.body, fontSize: 14, lineHeight: 20, color: colors.textSecondary },
  cta: { marginTop: spacing['3'] },
  owned: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing['2'], minHeight: 48 },
  ownedText: { fontFamily: fontFamily.bodySemiBold, fontSize: 15, color: colors.accent },
});
