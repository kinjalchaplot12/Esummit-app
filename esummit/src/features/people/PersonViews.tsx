/**
 * People (speakers and investors, mobile-api-v1.md §6.1 / §6.6) and sponsor logos.
 *   PersonAvatar — round photo, or the first letters of the name when there's none
 *   PersonTile   — avatar, name, "designation, organization"; tap → PersonSheet
 *   PersonSheet  — bottom sheet with the bio and a LinkedIn button
 *   SponsorLogo  — logo in a white rounded box; tap opens websiteUrl when there is one
 * Every field except id and name may be null: those lines are simply left out.
 */

import React from 'react';
import { Image, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Linkedin, X } from 'lucide-react-native';
import { Button, IconButton, PressableScale } from '../../components';
import { initials } from '../../lib/format';
import type { Person, Sponsor } from '../../lib/schemas';
import { colors, fontFamily, fontSize, radius, screenPadding, spacing } from '../../theme';

const open = (url: string | null) => {
  if (url) Linking.openURL(url).catch(() => undefined);
};

/** "Founder & CEO, Acme Labs", or whichever part exists. */
export function personRole(p: Person): string | null {
  return [p.designation, p.organization].filter(Boolean).join(', ') || null;
}

// ─── Avatar ───────────────────────────────────────────────────────────────────

export function PersonAvatar({ person, size }: { person: Person; size: number }) {
  const shape = { width: size, height: size, borderRadius: size / 2 };
  return (
    <View style={[styles.avatar, shape]}>
      {person.photoUrl ? (
        <Image source={{ uri: person.photoUrl }} style={[StyleSheet.absoluteFill, shape]} resizeMode="cover" />
      ) : (
        <Text style={[styles.avatarText, { fontSize: size * 0.32 }]}>{initials(person.name) || '?'}</Text>
      )}
    </View>
  );
}

// ─── Tile (rows and grids) ────────────────────────────────────────────────────

export const PERSON_TILE_WIDTH = 132;

export function PersonTile({
  person,
  onPress,
  width = PERSON_TILE_WIDTH,
}: {
  person: Person;
  onPress: () => void;
  /** Fixed width for sliding rows; pass `undefined`-free number, or use `fill` in grids. */
  width?: number | '100%';
}) {
  const role = personRole(person);
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${person.name}${role ? `, ${role}` : ''}. Show details`}
      style={[styles.tile, { width }]}
    >
      <PersonAvatar person={person} size={76} />
      {/* Name and role always take two lines each, so every tile is the same height. */}
      <Text style={styles.tileName} numberOfLines={2}>
        {person.name}
      </Text>
      <Text style={styles.tileRole} numberOfLines={2}>
        {role ?? ''}
      </Text>
    </PressableScale>
  );
}

// ─── Bio sheet ────────────────────────────────────────────────────────────────

export function PersonSheet({ person, onClose }: { person: Person | null; onClose: () => void }) {
  if (!person) return null;
  const role = personRole(person);
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" />
      <View style={styles.sheet}>
        <View style={styles.sheetTop}>
          <IconButton icon={X} onPress={onClose} accessibilityLabel="Close" />
        </View>
        <ScrollView contentContainerStyle={styles.sheetBody} showsVerticalScrollIndicator={false}>
          <PersonAvatar person={person} size={96} />
          <Text style={styles.sheetName} accessibilityRole="header">
            {person.name}
          </Text>
          {role ? <Text style={styles.sheetRole}>{role}</Text> : null}
          {person.talkTitle ? <Text style={styles.sheetTalk}>Talk: {person.talkTitle}</Text> : null}
          {person.bio ? <Text style={styles.sheetBio}>{person.bio}</Text> : null}
          {person.linkedinUrl ? (
            <Button
              label="LinkedIn"
              onPress={() => open(person.linkedinUrl)}
              leftIcon={<Linkedin size={16} color={colors.onPrimary} strokeWidth={2} />}
              accessibilityLabel={`Open ${person.name}'s LinkedIn`}
              style={styles.sheetButton}
            />
          ) : null}
        </ScrollView>
      </View>
    </Modal>
  );
}

// ─── Sponsor logo ─────────────────────────────────────────────────────────────

/** Side of the square sponsor box in sliding rows. */
export const SPONSOR_LOGO_WIDTH = 112;

export function SponsorLogo({ sponsor, width = SPONSOR_LOGO_WIDTH }: { sponsor: Sponsor; width?: number | '100%' }) {
  const content = (
    <View style={[styles.logoBox, { width }]}>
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

/** Fixed line heights: tiles reserve two lines for the name and two for the role. */
const NAME_LINE = Math.round(fontSize.sm * 1.3);
const ROLE_LINE = Math.round(fontSize.xxs * 1.35);

const styles = StyleSheet.create({
  avatar: {
    backgroundColor: colors.secondary,
    borderWidth: 2,
    borderColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarText: { fontFamily: fontFamily.heading, color: colors.accent },

  tile: {
    alignItems: 'center',
    gap: 4,
    paddingVertical: spacing['3'],
    paddingHorizontal: spacing['2'],
    backgroundColor: colors.card,
    borderColor: colors.cardBorder,
    borderWidth: 1,
    borderRadius: radius.card,
  },
  tileName: {
    fontFamily: fontFamily.headingSemiBold,
    fontSize: fontSize.sm,
    lineHeight: NAME_LINE,
    height: NAME_LINE * 2,
    color: colors.text,
    textAlign: 'center',
    textAlignVertical: 'center',
    marginTop: spacing['1'],
  },
  tileRole: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.xxs,
    lineHeight: ROLE_LINE,
    height: ROLE_LINE * 2,
    color: colors.textMuted,
    textAlign: 'center',
  },

  backdrop: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.6)' },
  sheet: {
    maxHeight: '80%',
    backgroundColor: colors.card,
    borderTopLeftRadius: radius.cardLg,
    borderTopRightRadius: radius.cardLg,
    borderColor: colors.cardBorder,
    borderWidth: 1,
    paddingBottom: spacing['8'],
  },
  sheetTop: { alignItems: 'flex-end', padding: spacing['2'] },
  sheetBody: { alignItems: 'center', paddingHorizontal: screenPadding, gap: spacing['2'] },
  sheetName: { fontFamily: fontFamily.heading, fontSize: fontSize['2xl'], color: colors.text, textAlign: 'center', marginTop: spacing['2'] },
  sheetRole: { fontFamily: fontFamily.body, fontSize: fontSize.base, color: colors.textMuted, textAlign: 'center' },
  sheetTalk: { fontFamily: fontFamily.bodySemiBold, fontSize: fontSize.sm, color: colors.accent, textAlign: 'center' },
  sheetBio: { fontFamily: fontFamily.body, fontSize: fontSize.base, color: colors.text, lineHeight: fontSize.base * 1.5, marginTop: spacing['2'] },
  sheetButton: { marginTop: spacing['3'] },

  /** Square, whatever the width. */
  logoBox: {
    aspectRatio: 1,
    borderRadius: radius.md,
    backgroundColor: colors.white,
    padding: spacing['2'],
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: { width: '100%', height: '100%' },
  logoName: { fontFamily: fontFamily.bodySemiBold, fontSize: fontSize.sm, color: colors.onWhite, textAlign: 'center' },
});
