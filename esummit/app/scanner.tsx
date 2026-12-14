/**
 * Scanner — volunteer check-in (/scanner), full-screen modal.
 *
 * Reachable only for volunteers / admins (`selectHasScanner`); anyone else is
 * redirected to Profile. The server still enforces the role on every scan
 * call (app spec §6.3) — this guard is cosmetic.
 *
 *   Camera     expo-camera CameraView, QR only, back camera
 *   Overlay    dimmed surround, Lavender-outlined scan window, close + torch
 *   On scan    pause scanning → validatePass() → haptic → bottom result sheet
 *   Scan next  hides the sheet and resumes scanning
 */

import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { Redirect, router } from 'expo-router';
import { CameraView, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import Animated, { SlideInDown, SlideOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Camera,
  CircleCheck,
  CircleX,
  Flashlight,
  FlashlightOff,
  TriangleAlert,
  X,
  type LucideIcon,
} from 'lucide-react-native';
import { Badge, Glass, IconButton, Screen, TactileButton } from '../src/components';
import { selectHasScanner, useAuthStore } from '../src/store/authStore';
import { validatePass, type ScanResult, type ScanStatus } from '../src/features/scanner/validatePass';
import { colors, fontFamily, iconStroke, iconStrokeActive, radius, screenPadding, spacing, typography } from '../src/theme';

const CORNER = 28;
const SHEET_OVERHANG = 40;

const close = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)/profile'));

export default function ScannerScreen(): React.JSX.Element {
  const allowed = useAuthStore(selectHasScanner);
  if (!allowed) return <Redirect href="/(tabs)/profile" />;
  return <Scanner />;
}

// ─── Scanner ──────────────────────────────────────────────────────────────────

type Sheet = { kind: 'checking' } | { kind: 'result'; result: ScanResult } | { kind: 'error' };

const STATUS: Record<ScanStatus, { label: string; color: string; icon: LucideIcon; haptic: Haptics.NotificationFeedbackType }> = {
  valid: {
    label: 'Valid – checked in',
    color: colors.success,
    icon: CircleCheck,
    haptic: Haptics.NotificationFeedbackType.Success,
  },
  already: {
    label: 'Already checked in',
    color: colors.warning,
    icon: TriangleAlert,
    haptic: Haptics.NotificationFeedbackType.Warning,
  },
  invalid: {
    label: 'Invalid pass',
    color: colors.danger,
    icon: CircleX,
    haptic: Haptics.NotificationFeedbackType.Error,
  },
};

function Scanner(): React.JSX.Element {
  const [permission, requestPermission] = useCameraPermissions();
  const [torch, setTorch] = useState(false);
  const [sheet, setSheet] = useState<Sheet | null>(null);
  // The camera can fire several events for one QR before state updates land.
  const locked = useRef(false);
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const windowSize = Math.min(width * 0.7, 280);

  const onScanned = useCallback(async ({ data }: BarcodeScanningResult) => {
    if (locked.current) return;
    locked.current = true;
    setSheet({ kind: 'checking' });
    try {
      const result = await validatePass(data);
      Haptics.notificationAsync(STATUS[result.status].haptic).catch(() => undefined);
      setSheet({ kind: 'result', result });
    } catch {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => undefined);
      setSheet({ kind: 'error' });
    }
  }, []);

  const scanNext = useCallback(() => {
    setSheet(null);
    locked.current = false;
  }, []);

  if (!permission) {
    return (
      <View style={[styles.root, styles.center]}>
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <PermissionScreen
        canAskAgain={permission.canAskAgain}
        onAllow={() => (permission.canAskAgain ? requestPermission() : Linking.openSettings())}
      />
    );
  }

  return (
    <View style={styles.root}>
      <CameraView
        style={StyleSheet.absoluteFill}
        facing="back"
        enableTorch={torch}
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={sheet ? undefined : onScanned}
      />

      {/* Dimmed surround with a clear square window */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <View style={styles.dim} />
        <View style={{ flexDirection: 'row', height: windowSize }}>
          <View style={styles.dim} />
          <View style={{ width: windowSize, height: windowSize }}>
            <View style={[styles.corner, styles.cornerTL]} />
            <View style={[styles.corner, styles.cornerTR]} />
            <View style={[styles.corner, styles.cornerBL]} />
            <View style={[styles.corner, styles.cornerBR]} />
          </View>
          <View style={styles.dim} />
        </View>
        <View style={[styles.dim, styles.hintArea]}>
          <Text style={styles.hint}>Point the camera at the attendee's pass QR</Text>
        </View>
      </View>

      <View style={[styles.topBar, { paddingTop: insets.top + spacing['2'] }]}>
        <IconButton icon={X} onPress={close} accessibilityLabel="Close scanner" />
        <Text maxFontSizeMultiplier={1.3} style={styles.title} accessibilityRole="header">
          Check-in
        </Text>
        <IconButton
          icon={torch ? FlashlightOff : Flashlight}
          onPress={() => setTorch((t) => !t)}
          accessibilityLabel={torch ? 'Turn flashlight off' : 'Turn flashlight on'}
          style={torch ? styles.torchOn : undefined}
        />
      </View>

      {sheet && (
        <Animated.View
          entering={SlideInDown.duration(250)}
          exiting={SlideOutDown.duration(200)}
          style={styles.sheetWrap}
          accessibilityLiveRegion="polite"
        >
          <Glass tint="tintSheet" radius={radius.sheet} style={[styles.sheet, { paddingBottom: insets.bottom + spacing['5'] + SHEET_OVERHANG }]}>
            <View style={styles.grabber} />
            <SheetBody sheet={sheet} />
            <TactileButton
              label="Scan next"
              onPress={scanNext}
              size="lg"
              fullWidth
              disabled={sheet.kind === 'checking'}
            />
          </Glass>
        </Animated.View>
      )}
    </View>
  );
}

// ─── Result sheet ─────────────────────────────────────────────────────────────

function SheetBody({ sheet }: { sheet: Sheet }): React.JSX.Element {
  if (sheet.kind === 'checking') {
    return (
      <View style={styles.statusRow}>
        <ActivityIndicator color={colors.accentText} />
        <Text style={[styles.status, { color: colors.text }]}>Checking pass…</Text>
      </View>
    );
  }

  if (sheet.kind === 'error') {
    return (
      <View style={styles.sheetBody}>
        <StatusRow color={colors.danger} icon={CircleX} label="Couldn't verify pass" />
        <Text style={styles.meta}>Check your connection and scan again.</Text>
      </View>
    );
  }

  const { result } = sheet;
  const s = STATUS[result.status];
  return (
    <View style={styles.sheetBody}>
      <StatusRow color={s.color} icon={s.icon} label={s.label} />
      {result.attendeeName ? (
        <>
          <Text maxFontSizeMultiplier={1.3} style={styles.name} numberOfLines={2}>
            {result.attendeeName}
          </Text>
          {result.tierName && <Badge label={result.tierName} tone="accent" />}
          {result.checkedInAt && (
            <Text style={styles.meta}>Checked in {formatCheckInTime(result.checkedInAt)}</Text>
          )}
        </>
      ) : (
        <Text style={styles.meta}>This QR isn't an E-Summit pass, or the pass doesn't exist.</Text>
      )}
    </View>
  );
}

function StatusRow({ color, icon: Icon, label }: { color: string; icon: LucideIcon; label: string }) {
  return (
    <View style={styles.statusRow}>
      <Icon size={24} color={color} strokeWidth={iconStrokeActive} />
      <Text style={[styles.status, { color }]}>{label}</Text>
    </View>
  );
}

function formatCheckInTime(iso: string): string {
  const d = new Date(iso);
  const time = d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
  const sameDay = d.toDateString() === new Date().toDateString();
  return sameDay ? `at ${time}` : `on ${d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}, ${time}`;
}

// ─── Permission ───────────────────────────────────────────────────────────────

function PermissionScreen({
  canAskAgain,
  onAllow,
}: {
  canAskAgain: boolean;
  onAllow: () => void;
}): React.JSX.Element {
  return (
    <Screen edges={['top', 'bottom']} contentStyle={styles.permission}>
      <View style={styles.permissionTop}>
        <IconButton icon={X} onPress={close} accessibilityLabel="Close scanner" />
      </View>
      <View style={styles.permissionBody}>
        <Camera size={36} color={colors.accent} strokeWidth={iconStroke} />
        <Text maxFontSizeMultiplier={1.3} style={styles.permissionTitle} accessibilityRole="header">
          Camera access needed
        </Text>
        <Text style={styles.permissionText}>
          To check attendees in, E-Summit scans the QR code on their pass with your camera. The
          camera is only used while this screen is open, and nothing is recorded.
        </Text>
        {!canAskAgain && (
          <Text style={styles.permissionText}>
            Camera access is turned off for E-Summit. Tap below to open Settings and allow it.
          </Text>
        )}
      </View>
      <TactileButton label="Allow camera" onPress={onAllow} size="lg" fullWidth />
    </Screen>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  center: { alignItems: 'center', justifyContent: 'center' },

  dim: { flex: 1, backgroundColor: colors.scanOverlay },
  // Lavender corner brackets around the clear scan window.
  corner: { position: 'absolute', width: CORNER, height: CORNER, borderColor: colors.accent },
  cornerTL: { top: 0, left: 0, borderTopWidth: 3, borderLeftWidth: 3, borderTopLeftRadius: radius.tile },
  cornerTR: { top: 0, right: 0, borderTopWidth: 3, borderRightWidth: 3, borderTopRightRadius: radius.tile },
  cornerBL: { bottom: 0, left: 0, borderBottomWidth: 3, borderLeftWidth: 3, borderBottomLeftRadius: radius.tile },
  cornerBR: { bottom: 0, right: 0, borderBottomWidth: 3, borderRightWidth: 3, borderBottomRightRadius: radius.tile },
  hintArea: { alignItems: 'center', paddingTop: spacing['6'], paddingHorizontal: screenPadding },
  hint: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: 14,
    color: colors.text,
    textAlign: 'center',
  },

  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: screenPadding,
  },
  title: { ...typography.sectionTitle, color: colors.text },
  torchOn: { backgroundColor: colors.primary },

  // The sheet runs past the bottom edge so only its top corners show rounded.
  sheetWrap: { position: 'absolute', left: 0, right: 0, bottom: -SHEET_OVERHANG },
  sheet: { paddingHorizontal: screenPadding, gap: spacing['5'] },
  grabber: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.accent,
    opacity: 0.3,
    marginTop: 10,
    marginBottom: -spacing['1'],
  },
  sheetBody: { gap: spacing['3'] },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: spacing['2'] },
  status: { fontFamily: fontFamily.bodyBold, fontSize: 17 },
  name: { fontFamily: fontFamily.display, fontSize: 30, lineHeight: 30, color: colors.text },
  meta: { fontFamily: fontFamily.body, fontSize: 14, lineHeight: 20, color: colors.textSecondary },

  permission: { paddingHorizontal: screenPadding, paddingBottom: spacing['6'] },
  permissionTop: { paddingTop: spacing['2'], alignItems: 'flex-start' },
  permissionBody: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing['4'] },
  permissionTitle: { ...typography.sectionTitle, color: colors.text, textAlign: 'center' },
  permissionText: {
    fontFamily: fontFamily.body,
    fontSize: 15,
    lineHeight: 22,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});
