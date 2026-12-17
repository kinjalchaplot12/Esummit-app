/**
 * Scanner — /scanner (mobile-api-v1.md §18, mobile-app-guide.md §9C, app-update-1.20 §2–§7).
 * The same scanner as the website's /scan, for organisers and volunteers.
 *
 * Only for accounts where GET /scanner/access says canScan; anyone else goes back to
 * Profile. Every scanner call is also checked on the server: NOT_SCANNER (access
 * removed) closes this screen and hides the button.
 *
 *   Header        close, "Scanner", who's scanning
 *   Scanning for  the gate or an event (remembered on the device) + the count line
 *   Camera        back or front (selfie) camera, switched with the flip button and remembered
 *                 on the device (cameraFacing.ts); QR only, square with lavender corners;
 *                 Start / Stop camera, torch (back camera only). Each QR is checked once while in view (scanGate.ts); one request
 *                 at a time; paused while a reason box is open. No offline scanning.
 *   Give a pass   (§18.8, canIssuePasses) on red NO_PASS / PASS_NOT_TODAY / NO_EVENT_PASS /
 *                 EVENT_PASS_ONLY results and on search rows; camera paused while open; from a
 *                 scan, the QR is checked again right after the pass is given.
 *   Result        big green "Allowed" / red "Not allowed", one buzz / two, plus a sound each
 *                 (scanSounds.ts: "ding-ding" / low buzz, also on silent), Undo this entry
 *   Find person   search + Mark present (with a reason)
 *   Recent        the last 10 entries, each with Undo. Refreshed after every scan, mark, undo.
 *
 * The server decides who may enter; the app sends exactly what the camera read and
 * shows the answer.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Linking, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Redirect, router } from 'expo-router';
import { CameraView, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Camera, CameraOff, Flashlight, FlashlightOff, SwitchCamera, X } from 'lucide-react-native';
import { api, scannerPasses, type ScanTarget } from '../src/api/client';
import { IconButton, KeyboardScrollView, SoftButton, TactileButton } from '../src/components';
import { queryKeys, useScannerAccessQuery } from '../src/data/queries';
import { createScanGate, forgetLastCode, shouldCheck, type ScanState } from '../src/features/scanner/scanGate';
import { loadSavedMode, modeKey, pickMode, saveMode, toTarget } from '../src/features/scanner/scannerMode';
import { loadSavedFacing, saveFacing, type CameraFacing } from '../src/features/scanner/cameraFacing';
import { GivePassSheet } from '../src/features/scanner/GivePassSheet';
import { givenLine } from '../src/features/scanner/givePassModel';
import { useScanSounds } from '../src/features/scanner/scanSounds';
import {
  ModePicker,
  PeopleSearch,
  ReasonSheet,
  RecentList,
  ResultCard,
  type ResultView,
} from '../src/features/scanner/ScannerViews';
import { AppApiError } from '../src/lib/errors';
import type { PassGiven, ScanEntry, ScannerModeOption, ScanPerson } from '../src/lib/schemas';
import { selectUser, useAuthStore } from '../src/store/authStore';
import { colors, fontFamily, iconStroke, radius, screenPadding, spacing, typography } from '../src/theme';

const CORNER = 28;

const close = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)/profile'));

export default function ScannerScreen(): React.JSX.Element {
  const access = useScannerAccessQuery();
  const [saved, setSaved] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    void loadSavedMode().then(setSaved);
  }, []);

  if (access.isPending || saved === undefined) {
    return (
      <View style={[styles.root, styles.center]}>
        <ActivityIndicator color={colors.accentText} />
      </View>
    );
  }
  if (access.isError) {
    return (
      <View style={[styles.root, styles.center, styles.pad]}>
        <Text style={styles.centerText}>No connection, try again.</Text>
        <SoftButton label="Try again" onPress={() => void access.refetch()} />
        <SoftButton label="Close" onPress={close} />
      </View>
    );
  }
  const first = pickMode(access.data.modes, saved);
  if (!access.data.canScan || !first) return <Redirect href="/(tabs)/profile" />;
  return <Scanner modes={access.data.modes} initial={first} canIssuePasses={access.data.canIssuePasses} />;
}

// ─── Scanner ──────────────────────────────────────────────────────────────────

type Pending =
  | { kind: 'undo'; entry: Pick<ScanEntry, 'id' | 'kind'>; name: string | null }
  | { kind: 'mark'; person: ScanPerson };

function Scanner({
  modes,
  initial,
  canIssuePasses,
}: {
  modes: ScannerModeOption[];
  initial: ScannerModeOption;
  canIssuePasses: boolean;
}): React.JSX.Element {
  const user = useAuthStore(selectUser);
  const queryClient = useQueryClient();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const box = Math.min(width - screenPadding * 2, 360);

  const [modeOpt, setModeOpt] = useState(initial);
  const target = useMemo(() => toTarget(modeOpt) as ScanTarget, [modeOpt]);
  const targetKey = modeKey(modeOpt);

  const [permission, requestPermission] = useCameraPermissions();
  const [cameraOn, setCameraOn] = useState(true);
  const [torch, setTorch] = useState(false);
  const playScanSound = useScanSounds();
  const [facing, setFacing] = useState<CameraFacing>('back');
  useEffect(() => {
    let alive = true;
    void loadSavedFacing().then((f) => {
      if (alive) setFacing(f);
    });
    return () => {
      alive = false;
    };
  }, []);
  const flipCamera = useCallback(() => {
    setTorch(false); // the front camera has no flashlight
    setFacing((f) => {
      const next: CameraFacing = f === 'back' ? 'front' : 'back';
      void saveFacing(next);
      return next;
    });
  }, []);
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<ResultView | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [refreshToken, setRefreshToken] = useState(0);
  // §18.8 Give a pass: the person, and the QR to scan again afterwards when opened from a scan.
  const [giving, setGiving] = useState<{ person: ScanPerson; code: string | null } | null>(null);
  const lastCode = useRef<string | null>(null);
  const issuable = useQuery({
    queryKey: ['scannerPasses'],
    queryFn: () => scannerPasses.list(),
    enabled: canIssuePasses,
    retry: false,
  });
  const giveEnabled = canIssuePasses && (issuable.data?.canIssue ?? false);

  const gate = useRef(createScanGate());
  const scanState = useRef<ScanState>('ready');
  scanState.current = pending || giving ? 'paused' : checking ? 'busy' : 'ready';

  const entries = useQuery({
    queryKey: ['scannerEntries', targetKey],
    queryFn: () => api.listEntries(target, 10),
    retry: false,
  });
  const { refetch: refetchEntries } = entries;

  const afterChange = useCallback(() => {
    void refetchEntries();
    setRefreshToken((n) => n + 1);
  }, [refetchEntries]);

  /** NOT_SCANNER → access removed: close and hide the button. NOT_FOUND on an event → reload modes. */
  const handleError = useCallback(
    (err: unknown): string => {
      if (err instanceof AppApiError) {
        if (err.code === 'NOT_SCANNER') {
          void queryClient.invalidateQueries({ queryKey: queryKeys.scannerAccess(user?.id ?? 'guest') });
          Alert.alert('Scanner access removed', err.message);
          close();
          return err.message;
        }
        if (err.code === 'NOT_FOUND' && target.mode === 'EVENT') {
          void queryClient.invalidateQueries({ queryKey: queryKeys.scannerAccess(user?.id ?? 'guest') });
        }
        if (err.code === 'NETWORK_ERROR') return 'No connection, try again.';
        return err.message;
      }
      return 'No connection, try again.';
    },
    [queryClient, target.mode, user?.id],
  );

  const changeMode = (o: ScannerModeOption) => {
    setModeOpt(o);
    void saveMode(o);
    setResult(null);
    setNotice(null);
    forgetLastCode(gate.current);
  };

  const onScanned = useCallback(
    async ({ data }: BarcodeScanningResult) => {
      if (!shouldCheck(gate.current, data, Date.now(), scanState.current)) return;
      scanState.current = 'busy';
      setChecking(true);
      setNotice(null);
      try {
        lastCode.current = data;
        const r = await api.scan(target, data);
        const allowed = r.result === 'ALLOWED';
        setResult({
          reason: r.reason ?? null,
          tone: allowed ? 'allowed' : 'denied',
          message: r.message,
          person: r.person ?? null,
          entry: r.entry ?? null,
          pass: r.pass,
          team: r.team,
        });
        playScanSound(allowed);
        void buzz(allowed);
        afterChange();
      } catch (err) {
        setResult(null);
        setNotice(handleError(err));
        playScanSound(false); // not checked = don't let them in yet
        void buzz(false);
      } finally {
        setChecking(false);
      }
    },
    [target, afterChange, handleError, playScanSound],
  );

  /** After a pass is given: show what was given; from a scan, check that QR again at once (§18.8). */
  const onPassGiven = async (given: PassGiven) => {
    const g = giving;
    setGiving(null);
    setNotice(givenLine(given, g?.person.name ?? ''));
    afterChange();
    if (!g?.code) return;
    setChecking(true);
    try {
      const r = await api.scan(target, g.code);
      const allowed = r.result === 'ALLOWED';
      setResult({
        reason: r.reason ?? null,
        tone: allowed ? 'allowed' : 'denied',
        message: r.message,
        person: r.person ?? null,
        entry: r.entry ?? null,
        pass: r.pass,
        team: r.team,
      });
      playScanSound(allowed);
      void buzz(allowed);
      afterChange();
    } catch (err) {
      setNotice(handleError(err));
    } finally {
      setChecking(false);
    }
  };

  const submitReason = async (reason: string) => {
    if (!pending) return;
    try {
      if (pending.kind === 'undo') {
        await api.undoEntry(pending.entry.kind, pending.entry.id, reason);
        setResult((r) => (r?.entry?.id === pending.entry.id ? null : r));
        setNotice(pending.name ? `Entry undone for ${pending.name}.` : 'Entry undone.');
      } else {
        const m = await api.markPresent(target, pending.person.id, reason);
        setResult({ tone: 'marked', message: `${m.person.name} is marked in.`, person: m.person, entry: m.entry });
        setNotice(null);
        void buzz(true);
      }
      setPending(null);
      afterChange();
    } catch (err) {
      // Already undone / already in: show the server's message and close the box.
      if (err instanceof AppApiError && (err.code === 'NOT_FOUND' || err.code === 'ALREADY_ENTERED')) {
        setNotice(err.message);
        setPending(null);
        afterChange();
        return;
      }
      throw new Error(handleError(err));
    }
  };

  const granted = permission?.granted === true;
  const status = pending
    ? 'Paused while you type a reason'
    : checking
      ? 'Checking…'
      : 'Point the camera at the QR';

  const gateCount = entries.data?.total ?? 0;
  const countLine = entries.data
    ? target.mode === 'GATE'
      ? `${gateCount} entered today`
      : `${entries.data.counts.in ?? 0} of ${entries.data.counts.registered ?? 0} registered are in`
    : entries.isError
      ? "Couldn't load the count"
      : ' ';

  return (
    <View style={styles.root}>
      <KeyboardScrollView
        style={styles.flex}
        contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing['2'], paddingBottom: insets.bottom + spacing['10'] }]}
      >
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text maxFontSizeMultiplier={1.3} style={styles.title} accessibilityRole="header">
              Scanner
            </Text>
            {user ? (
              <Text style={styles.who} numberOfLines={1}>
                Scanning as {user.name}
              </Text>
            ) : null}
          </View>
          <IconButton icon={X} onPress={close} accessibilityLabel="Close scanner" />
        </View>

        <View style={styles.modeBlock}>
          <ModePicker modes={modes} value={modeOpt} onChange={changeMode} />
          <Text style={styles.count} accessibilityLiveRegion="polite">
            {countLine}
          </Text>
        </View>

        {/* Camera */}
        <View style={[styles.cameraBox, { width: box, height: box }]}>
          {!permission ? (
            <ActivityIndicator color={colors.accentText} />
          ) : !granted ? (
            <View style={styles.permission}>
              <Camera size={36} color={colors.accent} strokeWidth={iconStroke} />
              <Text style={styles.permissionText}>
                {permission.canAskAgain
                  ? 'The camera reads the QR on each person’s phone. It’s only used while this screen is open, and nothing is recorded.'
                  : 'Camera access is off for E-Summit. Open Settings and allow the camera. You can still find people below.'}
              </Text>
              <TactileButton
                label={permission.canAskAgain ? 'Allow camera' : 'Open settings'}
                onPress={() => (permission.canAskAgain ? void requestPermission() : void Linking.openSettings())}
              />
            </View>
          ) : cameraOn ? (
            <>
              <CameraView
                style={StyleSheet.absoluteFill}
                facing={facing}
                enableTorch={facing === 'back' && torch}
                barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
                onBarcodeScanned={onScanned}
              />
              <View pointerEvents="none" style={StyleSheet.absoluteFill}>
                <View style={[styles.corner, styles.cornerTL]} />
                <View style={[styles.corner, styles.cornerTR]} />
                <View style={[styles.corner, styles.cornerBL]} />
                <View style={[styles.corner, styles.cornerBR]} />
              </View>
              {checking ? (
                <View style={styles.checking} pointerEvents="none">
                  <ActivityIndicator color={colors.text} size="large" />
                </View>
              ) : null}
            </>
          ) : (
            <View style={styles.permission}>
              <CameraOff size={36} color={colors.accent} strokeWidth={iconStroke} />
              <Text style={styles.permissionText}>Camera stopped.</Text>
            </View>
          )}
        </View>

        {granted ? (
          <View style={styles.cameraBar}>
            <Text style={styles.status} accessibilityLiveRegion="polite">
              {cameraOn ? status : 'Start the camera to scan'}
            </Text>
            <View style={styles.cameraButtons}>
              {cameraOn ? (
                <>
                  <IconButton
                    icon={SwitchCamera}
                    onPress={flipCamera}
                    accessibilityLabel={facing === 'back' ? 'Use the front camera' : 'Use the back camera'}
                  />
                  {facing === 'back' ? (
                    <IconButton
                      icon={torch ? FlashlightOff : Flashlight}
                      onPress={() => setTorch((t) => !t)}
                      accessibilityLabel={torch ? 'Turn flashlight off' : 'Turn flashlight on'}
                    />
                  ) : null}
                  <SoftButton
                    label="Stop camera"
                    onPress={() => {
                      setCameraOn(false);
                      setTorch(false);
                    }}
                  />
                </>
              ) : (
                <TactileButton label="Start camera" onPress={() => setCameraOn(true)} />
              )}
            </View>
          </View>
        ) : null}

        {notice ? (
          <Text style={styles.notice} accessibilityLiveRegion="polite">
            {notice}
          </Text>
        ) : null}

        {result ? (
          <ResultCard
            view={result}
            onGivePass={
              giveEnabled && result.person
                ? () => setGiving({ person: result.person!, code: lastCode.current })
                : undefined
            }
            onUndo={
              result.entry
                ? () =>
                    setPending({
                      kind: 'undo',
                      entry: result.entry!,
                      name: result.person?.name ?? null,
                    })
                : undefined
            }
          />
        ) : null}

        <PeopleSearch
          key={targetKey}
          target={target}
          targetKey={targetKey}
          refreshToken={refreshToken}
          onMark={(person) => setPending({ kind: 'mark', person })}
          onGivePass={giveEnabled ? (person) => setGiving({ person, code: null }) : undefined}
        />

        <RecentList
          entries={entries.data?.entries ?? []}
          loading={entries.isFetching}
          onUndo={(e) => setPending({ kind: 'undo', entry: e, name: e.person.name })}
        />
      </KeyboardScrollView>

      <GivePassSheet
        person={giving?.person ?? null}
        target={target}
        passTypes={issuable.data?.passTypes ?? []}
        onClose={() => setGiving(null)}
        onGiven={(given) => void onPassGiven(given)}
      />

      <ReasonSheet
        visible={pending !== null}
        title={pending?.kind === 'mark' ? 'Mark present' : 'Undo this entry'}
        hint={
          pending?.kind === 'mark'
            ? `Marking ${pending.person.name} by hand skips the checks (pass, registration). The reason is saved with your name.`
            : 'The entry is removed (a gate pass can be used again). The reason is saved with your name.'
        }
        placeholder={pending?.kind === 'mark' ? 'Phone battery dead, ID checked' : 'Scanned the wrong person'}
        confirmLabel={pending?.kind === 'mark' ? 'Mark present' : 'Undo entry'}
        onSubmit={submitReason}
        onClose={() => setPending(null)}
      />
    </View>
  );
}

/** One short buzz for allowed, two for not allowed. */
async function buzz(allowed: boolean): Promise<void> {
  try {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    if (!allowed) {
      await new Promise((r) => setTimeout(r, 140));
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    }
  } catch {
    // No haptics on this device.
  }
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center', gap: spacing['3'] },
  pad: { padding: screenPadding },
  centerText: { fontFamily: fontFamily.body, fontSize: 15, color: colors.textSecondary, textAlign: 'center' },
  content: { paddingHorizontal: screenPadding, gap: spacing['4'] },

  header: { flexDirection: 'row', alignItems: 'center', gap: spacing['3'] },
  headerText: { flex: 1 },
  title: { ...typography.screenTitle, fontSize: 40, lineHeight: 40, color: colors.text },
  who: { fontFamily: fontFamily.body, fontSize: 14, color: colors.textSecondary, marginTop: 2 },

  modeBlock: { gap: spacing['2'] },
  count: { fontFamily: fontFamily.bodySemiBold, fontSize: 14, color: colors.accentText, paddingHorizontal: 4 },

  cameraBox: {
    alignSelf: 'center',
    borderRadius: radius.card,
    overflow: 'hidden',
    backgroundColor: colors.stage,
    alignItems: 'center',
    justifyContent: 'center',
  },
  corner: { position: 'absolute', width: CORNER, height: CORNER, borderColor: colors.accent },
  cornerTL: { top: 16, left: 16, borderTopWidth: 3, borderLeftWidth: 3, borderTopLeftRadius: radius.tile },
  cornerTR: { top: 16, right: 16, borderTopWidth: 3, borderRightWidth: 3, borderTopRightRadius: radius.tile },
  cornerBL: { bottom: 16, left: 16, borderBottomWidth: 3, borderLeftWidth: 3, borderBottomLeftRadius: radius.tile },
  cornerBR: { bottom: 16, right: 16, borderBottomWidth: 3, borderRightWidth: 3, borderBottomRightRadius: radius.tile },
  checking: { ...StyleSheet.absoluteFill, backgroundColor: colors.overlay, alignItems: 'center', justifyContent: 'center' },
  permission: { alignItems: 'center', gap: spacing['3'], padding: spacing['5'] },
  permissionText: { fontFamily: fontFamily.body, fontSize: 14, lineHeight: 20, color: colors.textSecondary, textAlign: 'center' },

  cameraBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing['3'] },
  status: { flex: 1, fontFamily: fontFamily.bodyMedium, fontSize: 14, color: colors.textSecondary },
  cameraButtons: { flexDirection: 'row', alignItems: 'center', gap: spacing['2'] },
  notice: { fontFamily: fontFamily.bodySemiBold, fontSize: 14, lineHeight: 20, color: colors.warning },
});
