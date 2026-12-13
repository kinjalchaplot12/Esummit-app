/**
 * HomeSections — draws the server-driven section list, one known component
 * per section `type`. Unknown types never reach here (the schema drops them).
 * The stage runs edge to edge; card-like sections get the 20px side padding;
 * the people/sponsor rows pad themselves so they can scroll to the screen edge.
 */

import React from 'react';
import { StyleSheet, View } from 'react-native';
import { screenPadding } from '../../theme';
import { QuickLinks } from '../home/QuickLinks';
import { EventsPreview } from '../home/EventsPreview';
import { InvestorsShowcase, SpeakersShowcase, SponsorsShowcase } from '../home/Showcase';
import { UpNext } from '../home/UpNext';
import { Welcome } from '../home/Welcome';
import { AnnouncementBanner } from './blocks/AnnouncementBanner';
import { CtaCard } from './blocks/CtaCard';
import type { HomeSection } from './schema';

interface Props {
  sections: HomeSection[];
  onDismiss: (id: string) => void;
}

function renderSection(section: HomeSection, onDismiss: (id: string) => void): React.JSX.Element | null {
  switch (section.type) {
    case 'welcome':
      return <Welcome />;
    case 'quickLinks':
      return (
        <View style={styles.padded}>
          <QuickLinks />
        </View>
      );
    case 'upNext':
      return <UpNext />;
    case 'investors':
      return <InvestorsShowcase />;
    case 'speakers':
      return <SpeakersShowcase />;
    case 'sponsors':
      return <SponsorsShowcase />;
    case 'events':
      return <EventsPreview />;
    case 'banner':
      return (
        <View style={styles.padded}>
          <AnnouncementBanner section={section} onDismiss={onDismiss} />
        </View>
      );
    case 'cta':
      return (
        <View style={styles.padded}>
          <CtaCard section={section} />
        </View>
      );
  }
}

export function HomeSections({ sections, onDismiss }: Props): React.JSX.Element {
  return (
    <>
      {sections.map((s) => (
        <React.Fragment key={s.id}>{renderSection(s, onDismiss)}</React.Fragment>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  padded: { paddingHorizontal: screenPadding },
});
