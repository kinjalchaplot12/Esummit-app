import React, { useState } from 'react';
import { ActivityIndicator, Image, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { File } from 'expo-file-system';
import { api } from '../../api/client';
import { SoftButton, TactileButton } from '../../components';
import { errorMessage } from '../../lib/errors';
import { selectUser, useAuthStore } from '../../store/authStore';
import { colors, fontFamily, radius, spacing } from '../../theme';

const MAX_BYTES = 1024 * 1024;

async function jpegBytes(uri: string, width: number, height: number): Promise<ArrayBuffer> {
  const side = Math.min(width, height);
  const context = ImageManipulator.manipulate(uri);
  context.crop({ originX: Math.floor((width - side) / 2), originY: Math.floor((height - side) / 2), width: side, height: side });
  context.resize({ width: 512, height: 512 });
  const image = await context.renderAsync();
  for (const compress of [0.85, 0.65]) {
    const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress });
    const bytes = await new File(saved.uri).arrayBuffer();
    if (bytes.byteLength <= MAX_BYTES) return bytes;
  }
  throw new Error('This photo is too large after compression. Choose another image.');
}

export function ProfilePhotoEditor({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const user = useAuthStore(selectUser);
  const setUser = useAuthStore((s) => s.setUser);
  const refreshUser = useAuthStore((s) => s.refreshUser);
  const [selected, setSelected] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const close = () => {
    if (busy) return;
    setSelected(null);
    setError(null);
    onClose();
  };
  const choose = async () => {
    setError(null);
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 1,
      });
      if (!result.canceled && result.assets[0]) setSelected(result.assets[0]);
    } catch (err) {
      setError(errorMessage(err, 'Could not open your photos.'));
    }
  };
  const save = async () => {
    if (!selected || !user || busy) return;
    setBusy(true);
    setError(null);
    try {
      const bytes = await jpegBytes(selected.uri, selected.width, selected.height);
      const result = await api.saveProfilePhoto(bytes);
      setUser({ ...user, profilePhotoUrl: result.profilePhotoUrl });
      await refreshUser().catch(() => undefined);
      setSelected(null);
      onClose();
    } catch (err) {
      setError(errorMessage(err, 'Could not save your photo. Please try again.'));
    } finally {
      setBusy(false);
    }
  };
  const remove = async () => {
    if (!user || busy) return;
    setBusy(true);
    setError(null);
    try {
      await api.removeProfilePhoto();
      setUser({ ...user, profilePhotoUrl: null });
      await refreshUser().catch(() => undefined);
      setSelected(null);
      onClose();
    } catch (err) {
      setError(errorMessage(err, 'Could not remove your photo. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  return <Modal visible={visible} transparent animationType="fade" onRequestClose={close}>
    <Pressable style={styles.backdrop} onPress={close} accessibilityLabel="Close photo editor" />
    <View style={styles.center} pointerEvents="box-none">
      <View style={styles.card} accessibilityViewIsModal>
        <Text style={styles.title}>Profile photo</Text>
        <Text style={styles.hint}>Choose a photo, then crop and zoom it to fit.</Text>
        <View style={styles.preview}>
          {selected?.uri || user?.profilePhotoUrl ? <Image key={selected?.uri ?? user?.profilePhotoUrl} source={{ uri: selected?.uri ?? user?.profilePhotoUrl ?? '' }} style={styles.image} resizeMode="cover" /> :
            <Text style={styles.placeholder}>No photo yet</Text>}
        </View>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <SoftButton label={selected ? 'Choose another photo' : 'Choose photo'} onPress={() => void choose()} disabled={busy} fullWidth />
        {selected ? <TactileButton label="Save photo" onPress={() => void save()} loading={busy} fullWidth /> : null}
        {!selected && user?.profilePhotoUrl ? <SoftButton label="Remove photo" onPress={() => void remove()} disabled={busy} fullWidth /> : null}
        <SoftButton label="Cancel" onPress={close} disabled={busy} fullWidth />
        {busy ? <ActivityIndicator color={colors.accentText} /> : null}
      </View>
    </View>
  </Modal>;
}

const styles = StyleSheet.create({
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: colors.overlay },
  center: { flex: 1, justifyContent: 'center', padding: spacing['5'] },
  card: { backgroundColor: colors.profileSurface, borderColor: colors.profileBorder, borderWidth: 1, borderRadius: radius.sheet, padding: spacing['5'], gap: spacing['3'] },
  title: { fontFamily: fontFamily.displayBold, fontSize: 28, color: colors.text },
  hint: { fontFamily: fontFamily.body, fontSize: 14, color: colors.textSecondary },
  preview: { width: 180, height: 180, borderRadius: 90, overflow: 'hidden', backgroundColor: colors.surfaceRaised, alignSelf: 'center', alignItems: 'center', justifyContent: 'center' },
  image: { width: '100%', height: '100%' },
  placeholder: { fontFamily: fontFamily.body, color: colors.textSecondary },
  error: { fontFamily: fontFamily.body, color: colors.danger, fontSize: 13 },
});
