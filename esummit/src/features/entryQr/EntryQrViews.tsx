/**
 * The entry QR (mobile-app-guide.md §7, app-update-1.20 §10.1).
 *
 *   EntryQrTile   a small copy of the QR (64 × 64 on a white tile) in the corner of the
 *                 Profile badge card. It's a button: "Show my entry QR".
 *   EntryQrSheet  the pop-up with the QR big (260 × 260 on white), the note, Save QR and
 *                 Close. Tapping outside and the back button also close it. Brightness
 *                 goes up while it's open so scanners can read it.
 *
 * The image is the website's own PNG (`png` from GET /users/me/entry-qr), shown as it
 * is. The app never makes or changes a QR. It comes from the offline copy when there's
 * no connection.
 */

import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, Linking, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Check, Download, QrCode, X } from 'lucide-react-native';
import { SoftButton } from '../../components';
import { useEntryQrQuery } from '../../data/queries';
import { colors, fontFamily, iconStroke, radius, spacing, ticket, typography } from '../../theme';
import { useMaxBrightness } from '../passes/useMaxBrightness';

const TILE = 64;
const BIG = 260;

export const ENTRY_QR_NOTE =
  "Show this QR at the gate and at every event you're in. Everyone in a team is scanned with their own QR. Don't share it.";

/** The small QR in the badge card's corner; opens the big QR. */
export function EntryQrTile(): React.JSX.Element {
  const { data, isPending } = useEntryQrQuery();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel="Show my entry QR"
        hitSlop={4}
        style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
      >
        {data ? (
          <Image source={{ uri: data.png }} style={styles.tileImage} resizeMode="contain" />
        ) : isPending ? (
          <ActivityIndicator color={ticket.ink} />
        ) : (
          <QrCode size={28} color={ticket.ink} strokeWidth={iconStroke} />
        )}
      </Pressable>
      <EntryQrSheet visible={open} onClose={() => setOpen(false)} />
    </>
  );
}

/** The big QR pop-up. */
export function EntryQrSheet({ visible, onClose }: { visible: boolean; onClose: () => void }): React.JSX.Element {
  const { data, isPending, isError, refetch, isFetching } = useEntryQrQuery();
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
  useMaxBrightness(visible && !!data);

  useEffect(() => {
    if (!visible) setSaveState('idle');
  }, [visible]);

  const save = async () => {
    if (!data || saveState === 'saving') return;
    setSaveState('saving');
    try {
      const ok = await saveQrToPhotos(data.png);
      setSaveState(ok ? 'saved' : 'idle');
    } catch {
      setSaveState('idle');
      Alert.alert("Couldn't save the QR", 'Please try again. Your QR still shows here, also offline.');
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" />
      <View style={styles.center} pointerEvents="box-none">
        <View style={styles.card} accessibilityViewIsModal>
          <View style={styles.head}>
            <Text maxFontSizeMultiplier={1.3} style={styles.title} accessibilityRole="header">
              My entry QR
            </Text>
            <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" hitSlop={12} style={styles.closeX}>
              <X size={22} color={colors.accent} strokeWidth={iconStroke} />
            </Pressable>
          </View>

          <View style={styles.qrTile}>
            {data ? (
              <Image
                source={{ uri: data.png }}
                style={styles.qrImage}
                resizeMode="contain"
                accessibilityRole="image"
                accessibilityLabel="Your entry QR code"
              />
            ) : isPending || isFetching ? (
              <ActivityIndicator color={ticket.ink} />
            ) : isError ? (
              <View style={styles.qrError}>
                <Text style={styles.qrErrorText}>Couldn't load your QR. Check your connection and try again.</Text>
                <SoftButton label="Try again" onPress={() => void refetch()} />
              </View>
            ) : null}
          </View>

          <Text style={styles.note}>{ENTRY_QR_NOTE}</Text>

          <View style={styles.actions}>
            {data ? (
              <SoftButton
                label={saveState === 'saved' ? 'Saved to photos' : saveState === 'saving' ? 'Saving…' : 'Save QR'}
                icon={saveState === 'saved' ? Check : Download}
                onPress={() => void save()}
                disabled={saveState !== 'idle'}
                style={styles.action}
              />
            ) : null}
            <SoftButton label="Close" onPress={onClose} style={styles.action} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

/**
 * Saves the website's PNG to the phone's photos. Asks for permission only now. False if refused
 * or unavailable.
 *
 * The photo and file modules are loaded only when Save QR is tapped, and from
 * `expo-media-library/legacy`: the default (new) API needs the native module
 * `ExpoMediaLibraryNext`, which Expo Go doesn't include, and importing it at the top of
 * this file crashed every screen that shows the QR. If a native module is still missing,
 * Save QR says so and nothing else breaks.
 */
async function saveQrToPhotos(png: string): Promise<boolean> {
  let MediaLibrary: typeof import('expo-media-library/legacy');
  let FileSystem: typeof import('expo-file-system');
  try {
    MediaLibrary = await import('expo-media-library/legacy');
    FileSystem = await import('expo-file-system');
  } catch {
    Alert.alert("Save QR isn't available here", 'Your QR still shows in the app, also offline.');
    return false;
  }

  const permission = await MediaLibrary.requestPermissionsAsync(true, ['photo']);
  if (!permission.granted) {
    Alert.alert('Allow saving photos', 'To save your QR, let E-Summit add photos in your phone settings.', [
      { text: 'Not now', style: 'cancel' },
      { text: 'Open settings', onPress: () => void Linking.openSettings() },
    ]);
    return false;
  }
  const base64 = png.replace(/^data:image\/\w+;base64,/, '');
  const file = new FileSystem.File(FileSystem.Paths.cache, 'esummit-entry-qr.png');
  file.create({ overwrite: true });
  file.write(base64, { encoding: 'base64' });
  await MediaLibrary.saveToLibraryAsync(file.uri);
  return true;
}

const styles = StyleSheet.create({
  tile: {
    width: TILE,
    height: TILE,
    borderRadius: 12,
    backgroundColor: ticket.stub,
    padding: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.85, transform: [{ scale: 0.96 }] },
  tileImage: { width: TILE - 10, height: TILE - 10 },

  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: colors.overlay },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing['5'] },
  card: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: colors.surface,
    borderRadius: radius.cardLg,
    padding: spacing['5'],
    gap: spacing['4'],
  },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { ...typography.sectionTitle, color: colors.text },
  closeX: { minWidth: 44, minHeight: 44, alignItems: 'flex-end', justifyContent: 'center' },
  qrTile: {
    alignSelf: 'center',
    width: BIG + 24,
    height: BIG + 24,
    borderRadius: radius.card,
    backgroundColor: ticket.stub,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qrImage: { width: BIG, height: BIG },
  qrError: { alignItems: 'center', gap: spacing['3'], padding: spacing['5'] },
  qrErrorText: { fontFamily: fontFamily.body, fontSize: 14, lineHeight: 20, color: ticket.ink, textAlign: 'center' },
  note: { fontFamily: fontFamily.body, fontSize: 14, lineHeight: 20, color: colors.textSecondary, textAlign: 'center' },
  actions: { flexDirection: 'row', gap: spacing['3'] },
  action: { flex: 1 },
});
