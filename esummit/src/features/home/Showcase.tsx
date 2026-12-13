/**
 * Home showcase blocks (app-update-1.17.md §1–3), in this order after the countdown:
 *   Investors → Speakers → Sponsors
 * Each block: a title with "See all", this year's row, then a "Past …" row.
 * Rows slide sideways on their own (Marquee), like the website.
 * A block is hidden while loading, on an error, or when its list is empty,
 * and a "Past …" or this-year row is hidden when that part is empty.
 */

import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { Marquee, SectionTitle } from '../../components';
import { useInvestorsQuery, useSpeakersQuery, useSponsorsQuery } from '../../data/queries';
import type { Person, Sponsor } from '../../lib/schemas';
import { colors, fontFamily, fontSize, spacing } from '../../theme';
import { PersonSheet, PersonTile, SponsorLogo } from '../people/PersonViews';

const split = <T extends { isPast: boolean }>(list: T[]) => ({
  current: list.filter((x) => !x.isPast),
  past: list.filter((x) => x.isPast),
});

function Block({
  title,
  href,
  children,
}: {
  title: string;
  href: Href;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.block}>
      <SectionTitle title={title} actionLabel="See all" onActionPress={() => router.push(href)} />
      {children}
    </View>
  );
}

function RowLabel({ children }: { children: string }) {
  return <Text style={styles.rowLabel}>{children}</Text>;
}

function PeopleBlock({
  title,
  pastTitle,
  href,
  people,
}: {
  title: string;
  pastTitle: string;
  href: Href;
  people: Person[] | undefined;
}) {
  const [open, setOpen] = useState<Person | null>(null);
  if (!people || people.length === 0) return null;
  const { current, past } = split(people);

  const row = (list: Person[]) => (
    <Marquee>
      {list.map((p) => (
        <PersonTile key={p.id} person={p} onPress={() => setOpen(p)} />
      ))}
    </Marquee>
  );

  return (
    <Block title={title} href={href}>
      {current.length > 0 ? row(current) : null}
      {past.length > 0 ? (
        <>
          <RowLabel>{pastTitle}</RowLabel>
          {row(past)}
        </>
      ) : null}
      <PersonSheet person={open} onClose={() => setOpen(null)} />
    </Block>
  );
}

export function InvestorsShowcase(): React.JSX.Element | null {
  const { data } = useInvestorsQuery();
  return <PeopleBlock title="Investors" pastTitle="Past investors" href="/investors" people={data} />;
}

export function SpeakersShowcase(): React.JSX.Element | null {
  const { data } = useSpeakersQuery();
  return <PeopleBlock title="Speakers" pastTitle="Past speakers" href="/speakers" people={data} />;
}

export function SponsorsShowcase(): React.JSX.Element | null {
  const { data } = useSponsorsQuery();
  if (!data || data.length === 0) return null;
  const { current, past } = split(data);

  const row = (list: Sponsor[]) => (
    <Marquee speed={40}>
      {list.map((s) => (
        <SponsorLogo key={s.id} sponsor={s} />
      ))}
    </Marquee>
  );

  return (
    <Block title="Sponsors" href="/sponsors">
      {current.length > 0 ? row(current) : null}
      {past.length > 0 ? (
        <>
          <RowLabel>Past partners</RowLabel>
          {row(past)}
        </>
      ) : null}
    </Block>
  );
}

const styles = StyleSheet.create({
  block: { gap: spacing['3'] },
  rowLabel: {
    fontFamily: fontFamily.bodySemiBold,
    fontSize: fontSize.sm,
    color: colors.textMuted,
    marginTop: spacing['1'],
  },
});
