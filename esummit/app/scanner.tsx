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
import { Badge, Button, IconButton, Screen } from '../src/components';
import { selectHasScanner, useAuthStore } from '../src/store/authStore';
import { validatePass, type ScanResult, type ScanStatus } from '../src/features/scanner/validatePass';
import { colors, fontFamily, fontSize, radius, screenPadding, spacing } from '../src/theme';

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
          <View style={[styles.window, { width: windowSize, height: windowSize }]} />
          <View style={styles.dim} />
        </View>
        <View style={[styles.dim, styles.hintArea]}>
          <Text style={styles.hint}>Point the camera at the attendee's pass QR</Text>
        </View>
      </View>

      <View style={[styles.topBar, { paddingTop: insets.top + spacing['2'] }]}>
        <IconButton icon={X} onPress={close} accessibilityLabel="Close scanner" />
        <Text style={styles.title} accessibilityRole="header">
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
          style={[styles.sheet, { paddingBottom: insets.bottom + spacing['5'] }]}
          accessibilityLiveRegion="polite"
        >
          <SheetBody sheet={sheet} />
          <Button
            label="Scan next"
            onPress={scanNext}
            fullWidth
            disabled={sheet.kind === 'checking'}
          />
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
        <ActivityIndicator color={colors.accent} />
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
          <Text style={styles.name} numberOfLines={2}>
            {result.attendeeName}
          </Text>
          {result.tierName && <Badge label={result.tierName} tone="primary" />}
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
      <Icon size={24} color={color} strokeWidth={2.25} />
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
        <View style={styles.permissionIcon}>
          <Camera size={36} color={colors.accent} strokeWidth={1.75} />
        </View>
        <Text style={styles.permissionTitle} accessibilityRole="header">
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
      <Button label="Allow camera" onPress={onAllow} fullWidth />
    </Screen>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  center: { alignItems: 'center', justifyContent: 'center' },

  dim: { flex: 1, backgroundColor: colors.scanOverlay },
  window: { borderWidth: 2, borderColor: colors.accent, borderRadius: radius.md },
  hintArea: { alignItems: 'center', paddingTop: spacing['6'], paddingHorizontal: screenPadding },
  hint: {
    fontFamily: fontFamily.bodyMedium,
    fontSize: fontSize.sm,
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
  title: { fontFamily: fontFamily.heading, fontSize: fontSize.xl, color: colors.text },
  torchOn: { backgroundColor: colors.primary },

  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.card,
    borderTopLeftRadius: radius.cardLg,
    borderTopRightRadius: radius.cardLg,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: colors.cardBorder,
    paddingTop: spacing['6'],
    paddingHorizontal: screenPadding,
    gap: spacing['5'],
  },
  sheetBody: { gap: spacing['3'] },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: spacing['2'] },
  status: { fontFamily: fontFamily.bodySemiBold, fontSize: fontSize.md },
  name: { fontFamily: fontFamily.heading, fontSize: fontSize['2xl'], color: colors.text },
  meta: { fontFamily: fontFamily.body, fontSize: fontSize.sm, color: colors.textMuted },

  permission: { paddingHorizontal: screenPadding, paddingBottom: spacing['6'] },
  permissionTop: { paddingTop: spacing['2'], alignItems: 'flex-start' },
  permissionBody: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing['4'] },
  permissionIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.accentTint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing['2'],
  },
  permissionTitle: {
    fontFamily: fontFamily.heading,
    fontSize: fontSize['2xl'],
    color: colors.text,
    textAlign: 'center',
  },
  permissionText: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.base,
    lineHeight: 22,
    color: colors.textMuted,
    textAlign: 'center',
  },
});
