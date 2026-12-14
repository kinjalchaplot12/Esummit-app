/**
 * PassCard — the user's active pass as a ticket, shown at the gate (ui-redesign-v2-spec.md §5 "Passes").
 *   Top: ticket gradient (160deg) + jaali + a holographic sheen sweeping across
 *        (1.6s sweep, 2.9s pause; none with reduced motion), so a screenshot looks wrong.
 *        "E-Summit ’27, MNIT Jaipur" + Active pill, tier name, Holder / Pass code / Valid.
 *   Perforation: two notches cut from the sides with a dashed line between them.
 *   Stub (white): the QR (drawn on-device from the server's qrCodeData, §12.6) and
 *        "Show this at the gate".
 */

import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import QRCode from 'react-native-qrcode-svg';
import Svg, { Line } from 'react-native-svg';
import { Jaali, LivePing } from '../../components';
import { colors, fontFamily, radius, ticket, ticketGradient, typography } from '../../theme';

const QR_SIZE = 190;
const NOTCH = 24;
const SWEEP_MS = 1600;
const PAUSE_MS = 2900;

interface PassCardProps {
  /** e.g. "E-Summit ’27". */
  summitName: string;
  /** e.g. "MNIT Jaipur". */
  venue: string;
  /** Pass type name, e.g. "E-Summit pass + accommodation". */
  tierName: string;
  holderName: string;
  /** Human-readable code, e.g. "P27-7KQM-X2RD". */
  passCode: string;
  /** "16–17 Jan" or "2 days". */
  valid: string;
  /** Exactly what the QR encodes: the server's `qrCodeData`. */
  qrValue: string;
}

export function PassCard({ summitName, venue, tierName, holderName, passCode, valid, qrValue }: PassCardProps): React.JSX.Element {
  return (
    <View style={styles.card}>
      <LinearGradient colors={ticketGradient} start={{ x: 0.32, y: 0 }} end={{ x: 0.68, y: 1 }} style={styles.top}>
        <Jaali opacity={0.13} />
        <Sheen />
        <View style={styles.topRow}>
          <Text style={styles.summit} numberOfLines={1}>
            {summitName}, {venue}
          </Text>
          <View style={styles.activePill}>
            <LivePing />
            <Text style={styles.activeText}>Active</Text>
          </View>
        </View>
        <Text maxFontSizeMultiplier={1.3} style={styles.tier} numberOfLines={2} accessibilityRole="header">
          {tierName}
        </Text>
        <View style={styles.grid}>
          <Field label="Holder" value={holderName} flex={1.15} />
          <Field label="Pass code" value={passCode} flex={1.2} selectable />
          <Field label="Valid" value={valid} flex={0.7} />
        </View>
      </LinearGradient>

      <Perforation />

      <View style={styles.stub}>
        <View accessible accessibilityRole="image" accessibilityLabel={`Entry QR code for pass ${passCode}`}>
          <QRCode value={qrValue} size={QR_SIZE} color={ticket.ink} backgroundColor={ticket.stub} ecl="M" />
        </View>
        <Text style={styles.gate}>Show this at the gate</Text>
        <Text style={styles.note}>Works offline. The shine moves, so a screenshot won't pass.</Text>
      </View>
    </View>
  );
}

function Field({ label, value, flex, selectable }: { label: string; value: string; flex: number; selectable?: boolean }) {
  return (
    <View style={{ flex }}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Text style={styles.fieldValue} numberOfLines={1} selectable={selectable}>
        {value}
      </Text>
    </View>
  );
}

/** A diagonal light band sweeping left → right, then pausing. Off with reduced motion. Fills its parent. */
export function Sheen() {
  const reduceMotion = useReducedMotion();
  const [width, setWidth] = useState(0);
  const progress = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion || width === 0) return;
    progress.value = 0;
    progress.value = withRepeat(
      withSequence(
        withTiming(1, { duration: SWEEP_MS, easing: Easing.inOut(Easing.quad) }),
        withDelay(PAUSE_MS, withTiming(0, { duration: 0 })),
      ),
      -1,
    );
  }, [reduceMotion, width, progress]);

  const band = width * 0.45;
  const bandStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: interpolate(progress.value, [0, 1], [-band * 1.6, width + band * 0.6]) },
      { rotate: '20deg' },
    ],
  }));

  if (reduceMotion) return null;
  return (
    <View
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}
    >
      {width > 0 ? (
        <Animated.View style={[styles.band, { width: band }, bandStyle]}>
          <LinearGradient
            colors={ticket.sheen}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      ) : null}
    </View>
  );
}

/** Two half-circle notches cut from the card edges with a dashed line between them. */
function Perforation() {
  const [width, setWidth] = useState(0);
  return (
    <View style={styles.perforation} onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 ? (
        <Svg width={width} height={NOTCH} style={StyleSheet.absoluteFill}>
          <Line
            x1={NOTCH / 2 + 6}
            y1={NOTCH / 2}
            x2={width - NOTCH / 2 - 6}
            y2={NOTCH / 2}
            stroke={ticket.perforation}
            strokeWidth={1}
            strokeDasharray="6 5"
          />
        </Svg>
      ) : null}
      <View style={[styles.notch, styles.notchLeft]} />
      <View style={[styles.notch, styles.notchRight]} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.ticket, overflow: 'hidden' },
  top: { padding: 22, overflow: 'hidden' },
  band: { position: 'absolute', top: '-60%', bottom: '-60%', left: 0 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  summit: { flex: 1, fontFamily: fontFamily.bodySemiBold, fontSize: 13, color: ticket.summit },
  activePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 4,
    paddingLeft: 6,
    paddingRight: 10,
    borderRadius: radius.pill,
    backgroundColor: colors.inkVeil,
  },
  activeText: { fontFamily: fontFamily.bodyBold, fontSize: 12, color: colors.success },
  tier: { ...typography.ticketTier, color: colors.text, marginTop: 18 },
  grid: { flexDirection: 'row', gap: 12, marginTop: 20 },
  fieldLabel: { fontFamily: fontFamily.bodyMedium, fontSize: 11.5, color: ticket.label },
  fieldValue: { fontFamily: fontFamily.bodyBold, fontSize: 14.5, color: colors.text, marginTop: 2 },

  perforation: { height: NOTCH, backgroundColor: ticket.stub, justifyContent: 'center' },
  notch: {
    position: 'absolute',
    top: 0,
    width: NOTCH,
    height: NOTCH,
    borderRadius: NOTCH / 2,
    backgroundColor: colors.background,
  },
  notchLeft: { left: -NOTCH / 2 },
  notchRight: { right: -NOTCH / 2 },

  stub: { backgroundColor: ticket.stub, padding: 20, paddingTop: 8, alignItems: 'center', gap: 10 },
  gate: { fontFamily: fontFamily.bodyBold, fontSize: 15, color: ticket.ink, marginTop: 4 },
  note: { fontFamily: fontFamily.body, fontSize: 12.5, lineHeight: 17, color: ticket.note, textAlign: 'center' },
});
