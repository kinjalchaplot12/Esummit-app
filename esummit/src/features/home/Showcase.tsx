/**
 * Home people and sponsor blocks (ui-redesign-v2-spec.md §5 Home).
 *   Investors (first): "Investors 2027" (only once this year's are published),
 *             then "Past investors" (See all → the Past tab).
 *   Speakers: the same two rows.
 *   Sponsors: current and past rows appear independently when returned by the API.
 * Rows slide sideways on their own (Marquee), like the website: holding stops
 * them, swiping scrolls by hand, and they slide again after you let go.
 * Each block hides itself while loading, on error, and when empty.
 */

import React, { useState } from 'react';
import { Image, Linking, StyleSheet, Text, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { User } from 'lucide-react-native';
import { Glass, Marquee, PressableScale, SectionHeader } from '../../components';
import { summit } from '../../data/placeholder';
import { useInvestorsQuery, useSpeakersQuery, useSponsorsQuery } from '../../data/queries';
import type { Person, Sponsor } from '../../lib/schemas';
import { colors, fontFamily, iconStroke, placeholderTone, radius, screenPadding, spacing } from '../../theme';
import { PersonSheet, personRole } from '../people/PersonViews';

const YEAR = summit.startDate.slice(0, 4);
const TILE_W = 118;
const TILE_H = 156;
const GAP = spacing['3'];

/** Slides on its own (Marquee): stops while held, swipes by hand, resumes on release. */
function PeopleRow({ people, past, onOpen }: { people: Person[]; past: boolean; onOpen: (p: Person) => void }) {
  return (
    <Marquee gap={GAP} style={styles.marquee}>
      {people.map((p, i) => (
        <PersonTile key={p.id} person={p} index={i} past={past} onPress={() => onOpen(p)} />
      ))}
    </Marquee>
  );
}

function PersonTile({ person, index, past, onPress }: { person: Person; index: number; past: boolean; onPress: () => void }) {
  const role = personRole(person);
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${person.name}${role ? `, ${role}` : ''}${past && person.year ? `, ${person.year}` : ''}. Show details`}
      style={[styles.tile, past && styles.tilePast]}
    >
      {person.photoUrl ? (
        <Image source={{ uri: person.photoUrl }} style={StyleSheet.absoluteFill} resizeMode="cover" />
      ) : (
        <View style={[StyleSheet.absoluteFill, styles.noPhoto, { backgroundColor: placeholderTone(index) }]}>
          <User size={56} color={colors.accent} strokeWidth={iconStroke} style={styles.silhouette} />
        </View>
      )}
      {past && person.year ? (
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
            <Text style={styles.plateRole} numberOfLines={1}>
              {role}
            </Text>
          ) : null}
        </View>
      </Glass>
    </PressableScale>
  );
}

function PeopleBlock({
  title,
  pastTitle,
  href,
  people,
}: {
  /** e.g. "Speakers" → "Speakers 2027". */
  title: string;
  pastTitle: string;
  href: '/speakers' | '/investors';
  people: Person[] | undefined;
}) {
  const [open, setOpen] = useState<Person | null>(null);
  if (!people || people.length === 0) return null;
  const current = people.filter((p) => !p.isPast);
  const past = people.filter((p) => p.isPast);

  return (
    <View style={styles.block}>
      {current.length > 0 ? (
        <View>
          <Header title={`${title} ${YEAR}`} href={href} />
          <PeopleRow people={current} past={false} onOpen={setOpen} />
        </View>
      ) : null}
      {past.length > 0 ? (
        <View>
          <Header title={pastTitle} href={`${href}?tab=past`} />
          <PeopleRow people={past} past onOpen={setOpen} />
        </View>
      ) : null}
      <PersonSheet person={open} onClose={() => setOpen(null)} />
    </View>
  );
}

function Header({ title, href }: { title: string; href: Href }) {
  return (
    <View style={styles.header}>
      <SectionHeader title={title} actionLabel="See all" onActionPress={() => router.push(href)} />
    </View>
  );
}

export function SpeakersShowcase(): React.JSX.Element | null {
  const { data } = useSpeakersQuery();
  return <PeopleBlock title="Speakers" pastTitle="Past speakers" href="/speakers" people={data} />;
}

export function InvestorsShowcase(): React.JSX.Element | null {
  const { data } = useInvestorsQuery();
  return <PeopleBlock title="Investors" pastTitle="Past investors" href="/investors" people={data} />;
}

export function SponsorsShowcase(): React.JSX.Element | null {
  const { data } = useSponsorsQuery();
  if (!data || data.length === 0) return null;
  const current = data.filter((s) => !s.isPast);
  const past = data.filter((s) => s.isPast);

  return (
    <View style={styles.block}>
      {current.length > 0 ? <SponsorRow title="Sponsors" sponsors={current} /> : null}
      {past.length > 0 ? <SponsorRow title="Past partners" sponsors={past} /> : null}
    </View>
  );
}

function SponsorRow({ title, sponsors }: { title: string; sponsors: Sponsor[] }) {
  return (
    <View>
      <Header title={title} href="/sponsors" />
      <Marquee speed={40} gap={GAP} style={styles.marquee}>
        {sponsors.map((s) => (
          <PressableScale
            key={s.id}
            disabled={!s.websiteUrl}
            onPress={() => s.websiteUrl && Linking.openURL(s.websiteUrl).catch(() => undefined)}
            accessibilityRole={s.websiteUrl ? 'link' : undefined}
            accessibilityLabel={s.websiteUrl ? `${s.name}. Open website` : s.name}
            style={styles.logoTile}
          >
            {s.logoUrl ? (
              <Image source={{ uri: s.logoUrl }} style={styles.logo} resizeMode="contain" />
            ) : (
              <Text style={styles.logoName} numberOfLines={2}>
                {s.name}
              </Text>
            )}
          </PressableScale>
        ))}
      </Marquee>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: 28 },
  header: { paddingHorizontal: screenPadding },
  /** These rows already run edge to edge, so cancel the Marquee's own bleed. */
  marquee: { marginHorizontal: 0 },

  tile: { width: TILE_W, height: TILE_H, borderRadius: radius.list, overflow: 'hidden' },
  tilePast: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.divider },
  noPhoto: { alignItems: 'center', justifyContent: 'center' },
  silhouette: { opacity: 0.3, marginBottom: 36 },
  yearChip: { position: 'absolute', top: 6, left: 6 },
  yearText: {
    fontFamily: fontFamily.displayBold,
    fontSize: 13,
    color: colors.text,
    paddingVertical: 3,
    paddingHorizontal: spacing['2'],
  },
  plate: { position: 'absolute', left: 6, right: 6, bottom: 6 },
  plateInner: { paddingVertical: spacing['2'], paddingHorizontal: 9 },
  plateName: { fontFamily: fontFamily.bodyBold, fontSize: 13, color: colors.text },
  plateRole: { fontFamily: fontFamily.body, fontSize: 11, color: colors.textSecondary },

  /** Square white tile, logo contained inside. */
  logoTile: {
    width: 104,
    height: 104,
    borderRadius: 14,
    backgroundColor: colors.text,
    padding: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: { width: '100%', height: '100%' },
  logoName: { fontFamily: fontFamily.bodySemiBold, fontSize: 11, color: colors.onLight, textAlign: 'center' },
});
