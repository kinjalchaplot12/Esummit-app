/**
 * "One detail missing" (mobile-api-v1.md §14.1 `missing`): applicants and CAs who applied
 * before the Instagram ID was required are asked once per app launch, with "Later" (asks
 * again next launch). "Add it now" opens the CA section, which has the box (§14.3). Once
 * `missing` is empty it never shows again.
 */

import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { SoftButton, TactileButton } from '../../components';
import { useAmbassadorQuery } from '../../data/queries';
import { colors, fontFamily, radius, spacing } from '../../theme';

/** Closed this launch (Later, or Add it now): don't ask again until the app starts again. */
let closedThisLaunch = false;

export function MissingDetailSheet(): React.JSX.Element | null {
  const { data } = useAmbassadorQuery();
  const [closed, setClosed] = useState(closedThisLaunch);
  if (closed || data?.missing.includes('instagram') !== true) return null;
  const close = () => {
    closedThisLaunch = true;
    setClosed(true);
  };
  return (
    <Modal visible transparent animationType="fade" onRequestClose={close}>
      <Pressable style={styles.backdrop} onPress={close} accessibilityLabel="Later" />
      <View style={styles.center} pointerEvents="box-none">
        <View style={styles.card} accessibilityViewIsModal>
          <Text style={styles.title}>One detail missing</Text>
          <Text style={styles.text}>Add your Instagram ID to your Campus Ambassador application.</Text>
          <TactileButton
            label="Add it now"
            fullWidth
            onPress={() => {
              close();
              router.push('/ambassador');
            }}
          />
          <SoftButton label="Later" onPress={close} fullWidth />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: colors.overlay },
  center: { flex: 1, justifyContent: 'center', padding: spacing['6'] },
  card: { backgroundColor: colors.surface, borderRadius: radius.list, padding: 20, gap: spacing['3'] },
  title: { fontFamily: fontFamily.bodySemiBold, fontSize: 18, color: colors.text },
  text: { fontFamily: fontFamily.body, fontSize: 15, lineHeight: 22, color: colors.textSecondary },
});
