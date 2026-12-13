/**
 * PassCard — the user's active pass, shown at the gate.
 *   Gradient (Rebecca Purple → Indigo Ink): summit name, tier name, "Active" badge
 *   White box with the QR (drawn on-device from the server's qrCodeData, §12.6)
 *   Holder name + pass code, dashed divider, "Show at the gate"
 */

import React, { useState } from 'react';
import { StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import QRCode from 'react-native-qrcode-svg';
import Svg, { Line } from 'react-native-svg';
import { ScanLine } from 'lucide-react-native';
import { Badge } from '../../components';
import { colors, fontFamily, fontSize, passGradient, radius, spacing } from '../../theme';

const QR_SIZE = 200;

interface PassCardProps {
  summitName: string;
  /** Pass type name, e.g. "E-Summit pass + accommodation". */
  tierName: string;
  holderName: string;
  /** Human-readable code under the QR, e.g. "P27-7KQM-X2RD". */
  passCode: string;
  /** Exactly what the QR encodes: the server's `qrCodeData`. */
  qrValue: string;
}

export function PassCard({ summitName, tierName, holderName, passCode, qrValue }: PassCardProps): React.JSX.Element {
  return (
    <LinearGradient {...passGradient} style={styles.card}>
      <View style={styles.top}>
        <View style={styles.titles}>
          <Text style={styles.summit} numberOfLines={1}>
            {summitName}
          </Text>
          <Text style={styles.tier} numberOfLines={2} accessibilityRole="header">
            {tierName}
          </Text>
        </View>
        <Badge label="Active" tone="success" />
      </View>

      <View
        style={styles.qrBox}
        accessible
        accessibilityRole="image"
        accessibilityLabel={`Entry QR code for pass ${passCode}`}
      >
        <QRCode
          value={qrValue}
          size={QR_SIZE}
          color={colors.onWhite}
          backgroundColor={colors.white}
          ecl="M"
        />
      </View>

      <View style={styles.holder}>
        <Text style={styles.name} numberOfLines={1}>
          {holderName}
        </Text>
        <Text style={styles.passId} selectable>
          {passCode}
        </Text>
      </View>

      <DashedLine />

      <View style={styles.footer}>
        <ScanLine size={16} color={colors.passMuted} strokeWidth={2} />
        <Text style={styles.footerText}>Show this at the gate</Text>
      </View>
    </LinearGradient>
  );
}

/** Dashed rule drawn with SVG (borderStyle: 'dashed' on one side is unreliable on iOS). */
function DashedLine() {
  const [width, setWidth] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);
  return (
    <View style={styles.dashed} onLayout={onLayout}>
      {width > 0 && (
        <Svg width={width} height={1}>
          <Line
            x1={0}
            y1={0.5}
            x2={width}
            y2={0.5}
            stroke={colors.passDivider}
            strokeWidth={1}
            strokeDasharray="6 5"
          />
        </Svg>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.cardLg, padding: spacing['6'], gap: spacing['5'] },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing['3'] },
  titles: { flex: 1, gap: spacing['1'] },
  summit: { fontFamily: fontFamily.bodyMedium, fontSize: fontSize.sm, color: colors.passMuted },
  tier: { fontFamily: fontFamily.heading, fontSize: fontSize['4xl'], color: colors.onPrimary },
  qrBox: {
    alignSelf: 'center',
    backgroundColor: colors.white,
    borderRadius: radius.card,
    padding: spacing['4'],
  },
  holder: { alignItems: 'center', gap: spacing['1'] },
  name: { fontFamily: fontFamily.headingSemiBold, fontSize: fontSize.lg, color: colors.onPrimary },
  passId: {
    fontFamily: fontFamily.headingMedium,
    fontSize: fontSize.sm,
    color: colors.passMuted,
    letterSpacing: 1.5,
  },
  dashed: { height: 1 },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing['2'] },
  footerText: { fontFamily: fontFamily.bodyMedium, fontSize: fontSize.sm, color: colors.passMuted },
});
