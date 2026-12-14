/**
 * People (speakers and investors, mobile-api-v1.md §6.1 / §6.6) and sponsor logos.
 *   PersonTile   — 3:4 portrait: photo (or initials on a placeholder tone), glass name plate,
 *                  glass year chip when the person has a year; tap → PersonSheet
 *   PersonSheet  — glass bottom sheet: springs up, swipe down or tap outside to close;
 *                  photo, name, role, talk, bio (scrolls), LinkedIn
 *   SponsorLogo  — logo on a white tile; tap opens websiteUrl when there is one
 * Every field except id and name may be null: those lines are simply left out.
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  Image,
  Linking,
  Modal,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Linkedin } from 'lucide-react-native';
import { Glass, PressableScale, SoftButton } from '../../components';
import { initials } from '../../lib/format';
import type { Person, Sponsor } from '../../lib/schemas';
import { colors, fontFamily, placeholderTone, radius, screenPadding, spacing } from '../../theme';

const open = (url: string | null) => {
  if (url) Linking.openURL(url).catch(() => undefined);
};

/** "Founder & CEO, Acme Labs", or whichever part exists. */
export function personRole(p: Person): string | null {
  return [p.designation, p.organization].filter(Boolean).join(', ') || null;
}

// ─── Tile (grids) ─────────────────────────────────────────────────────────────

export function PersonTile({ person, onPress }: { person: Person; onPress: () => void }) {
  const role = personRole(person);
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${person.name}${role ? `, ${role}` : ''}${person.year ? `, ${person.year}` : ''}. Show details`}
      style={[styles.tile, !person.photoUrl && { backgroundColor: placeholderTone(person.id) }]}
    >
      {person.photoUrl ? (
        <Image source={{ uri: person.photoUrl }} style={StyleSheet.absoluteFill} resizeMode="cover" />
      ) : (
        <Text maxFontSizeMultiplier={1.3} style={styles.tileInitials}>{initials(person.name) || '?'}</Text>
      )}
      {person.year ? (
        <Glass radius={radius.chip} style={styles.yearChip}>
          <Text style={styles.yearText}>{person.year}</Text>
        </Glass>
      ) : null}
      <Glass radius={12} style={styles.plate}>
        <View style={styles.plateInner}>
          <Text style={styles.plateName} numberOfLines={1}>
            {person.name}
          </Text>
          {role ? (
            <Text style={styles.plateRole} numberOfLines={2}>
              {role}
            </Text>
          ) : null}
        </View>
      </Glass>
    </PressableScale>
  );
}

// ─── Bio sheet ────────────────────────────────────────────────────────────────

const CLOSE_MS = 220;

export function PersonSheet({ person, onClose }: { person: Person | null; onClose: () => void }) {
  // Keep the last person on screen while the sheet slides away.
  const [shown, setShown] = useState<Person | null>(person);
  useEffect(() => {
    if (person) setShown(person);
  }, [person]);

  if (!person || !shown) return null;
  return <SheetBody person={shown} onClose={onClose} />;
}

function SheetBody({ person, onClose }: { person: Person; onClose: () => void }) {
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const y = useSharedValue(height);
  const backdrop = useSharedValue(0);
  const closing = useRef(false);
  const role = personRole(person);

  useEffect(() => {
    y.value = reduceMotion ? withTiming(0, { duration: 1 }) : withSpring(0, { damping: 18, stiffness: 180 });
    backdrop.value = withTiming(1, { duration: 250 });
  }, [y, backdrop, reduceMotion]);

  const close = () => {
    if (closing.current) return;
    closing.current = true;
    y.value = withTiming(height, { duration: CLOSE_MS });
    backdrop.value = withTiming(0, { duration: CLOSE_MS });
    setTimeout(onClose, CLOSE_MS);
  };

  // Drag the top of the sheet down to close it; the bio below keeps its own scrolling.
  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => g.dy > 4 && Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderMove: (_, g) => {
        y.value = Math.max(0, g.dy);
      },
      onPanResponderRelease: (_, g) => {
        if (g.dy > 100 || g.vy > 0.8) close();
        else y.value = withSpring(0, { damping: 18, stiffness: 180 });
      },
    }),
  ).current;

  const sheetStyle = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  const backdropStyle = useAnimatedStyle(() => ({ opacity: backdrop.value }));

  return (
    <Modal visible transparent animationType="none" statusBarTranslucent onRequestClose={close}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, backdropStyle]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityRole="button" accessibilityLabel="Close" />
      </Animated.View>
      {/* The sheet runs past the bottom edge so only its top corners show rounded. */}
      <Animated.View style={[styles.sheetWrap, { maxHeight: height * 0.85 }, sheetStyle]}>
        <Glass tint="tintSheet" radius={radius.sheet} style={styles.sheet}>
          <View {...pan.panHandlers} style={styles.sheetHead}>
            <View style={styles.grabber} />
            <View style={styles.headRow}>
              <View style={[styles.photo, !person.photoUrl && { backgroundColor: placeholderTone(person.id) }]}>
                {person.photoUrl ? (
                  <Image source={{ uri: person.photoUrl }} style={StyleSheet.absoluteFill} resizeMode="cover" />
                ) : (
                  <Text maxFontSizeMultiplier={1.3} style={styles.photoInitials}>{initials(person.name) || '?'}</Text>
                )}
              </View>
              <View style={styles.headText}>
                <Text maxFontSizeMultiplier={1.3} style={styles.sheetName} accessibilityRole="header">
                  {person.name}
                </Text>
                {role ? <Text style={styles.sheetRole}>{role}</Text> : null}
              </View>
            </View>
          </View>
          <ScrollView
            contentContainerStyle={[styles.sheetBody, { paddingBottom: insets.bottom + spacing['6'] + SHEET_OVERHANG }]}
            showsVerticalScrollIndicator={false}
          >
            {person.talkTitle ? <Text style={styles.sheetTalk}>{person.talkTitle}</Text> : null}
            {person.bio ? <Text style={styles.sheetBio}>{person.bio}</Text> : null}
            {person.linkedinUrl ? (
              <SoftButton
                label="LinkedIn"
                icon={Linkedin}
                onPress={() => open(person.linkedinUrl)}
                accessibilityLabel={`Open ${person.name}'s LinkedIn`}
                style={styles.sheetButton}
              />
            ) : null}
          </ScrollView>
        </Glass>
      </Animated.View>
    </Modal>
  );
}

// ─── Sponsor logo ─────────────────────────────────────────────────────────────

/** White tile, logo contained with 14px padding. Fills its grid cell. */
export function SponsorLogo({ sponsor }: { sponsor: Sponsor }) {
  const content = (
    <View style={styles.logoBox}>
      {sponsor.logoUrl ? (
        <Image source={{ uri: sponsor.logoUrl }} style={styles.logo} resizeMode="contain" />
      ) : (
        <Text style={styles.logoName} numberOfLines={2}>
          {sponsor.name}
        </Text>
      )}
    </View>
  );
  if (!sponsor.websiteUrl) {
    return (
      <View accessible accessibilityLabel={sponsor.name}>
        {content}
      </View>
    );
  }
  return (
    <PressableScale
      onPress={() => open(sponsor.websiteUrl)}
      accessibilityRole="link"
      accessibilityLabel={`${sponsor.name}. Open website`}
    >
      {content}
    </PressableScale>
  );
}

const SHEET_OVERHANG = 40;

const styles = StyleSheet.create({
  // Tile
  tile: { width: '100%', aspectRatio: 3 / 4, borderRadius: radius.list, overflow: 'hidden', backgroundColor: colors.surface },
  tileInitials: {
    position: 'absolute',
    top: '28%',
    alignSelf: 'center',
    fontFamily: fontFamily.display,
    fontSize: 40,
    lineHeight: 44,
    color: colors.accent,
    opacity: 0.5,
  },
  yearChip: { position: 'absolute', top: 8, left: 8 },
  yearText: { fontFamily: fontFamily.displayBold, fontSize: 13, color: colors.text, paddingVertical: 3, paddingHorizontal: 8 },
  plate: { position: 'absolute', left: 8, right: 8, bottom: 8 },
  plateInner: { padding: 10, gap: 2 },
  plateName: { fontFamily: fontFamily.bodyBold, fontSize: 14, color: colors.text },
  plateRole: { fontFamily: fontFamily.body, fontSize: 12, lineHeight: 16, color: colors.textSecondary },

  // Sheet
  backdrop: { backgroundColor: colors.overlay },
  sheetWrap: { position: 'absolute', left: 0, right: 0, bottom: -SHEET_OVERHANG },
  sheet: { flexShrink: 1 },
  sheetHead: { paddingHorizontal: screenPadding, paddingBottom: spacing['4'] },
  grabber: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.accent,
    opacity: 0.3,
    marginTop: 10,
    marginBottom: spacing['4'],
  },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: spacing['4'] },
  photo: {
    width: 72,
    height: 72,
    borderRadius: radius.list,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  photoInitials: { fontFamily: fontFamily.display, fontSize: 26, color: colors.accent, opacity: 0.6 },
  headText: { flex: 1, gap: 4 },
  sheetName: { fontFamily: fontFamily.display, fontSize: 30, lineHeight: 30, color: colors.text },
  sheetRole: { fontFamily: fontFamily.body, fontSize: 14, lineHeight: 20, color: colors.textSecondary },
  sheetBody: { paddingHorizontal: screenPadding, gap: spacing['3'] },
  sheetTalk: { fontFamily: fontFamily.bodySemiBold, fontSize: 15, lineHeight: 21, color: colors.accentText },
  sheetBio: { fontFamily: fontFamily.body, fontSize: 15, lineHeight: 23, color: colors.textSecondary },
  sheetButton: { alignSelf: 'flex-start', marginTop: spacing['2'] },

  // Sponsor
  logoBox: {
    height: 84,
    borderRadius: radius.tile,
    backgroundColor: colors.text,
    padding: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: { width: '100%', height: '100%' },
  logoName: { fontFamily: fontFamily.bodySemiBold, fontSize: 13, color: colors.onLight, textAlign: 'center' },
});
