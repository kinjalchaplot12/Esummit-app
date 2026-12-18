/**
 * HomeSections — draws the server-driven section list, one known component
 * per section `type`. Unknown types never reach here (the schema drops them).
 * The stage runs edge to edge; card-like sections get the 20px side padding;
 * the people/sponsor rows pad themselves so they can scroll to the screen edge.
 */

import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { LogoBox } from '../../components/LogoBox';
import { colors, screenPadding } from '../../theme';
import { QuickLinks } from '../home/QuickLinks';
import { FlagshipCarousel } from '../home/FlagshipCarousel';
import { SpeakerSessionsCarousel } from '../home/SpeakerSessionsCarousel';
import { InvestorsShowcase, SpeakersShowcase, SponsorsShowcase } from '../home/Showcase';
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
      return <><Welcome /><FlagshipCarousel /><SpeakerSessionsCarousel /></>;
    case 'quickLinks':
      return (
        <View style={styles.padded}>
          <QuickLinks />
        </View>
      );
    case 'upNext':
      return null;
    case 'investors':
      return <InvestorsShowcase />;
    case 'speakers':
      return <SpeakersShowcase />;
    case 'sponsors':
      return <SponsorsShowcase />;
    case 'events':
      return null;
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
      <HomeClosingImage />
    </>
  );
}

/** Full artwork stays visible; the edge fades blend it into the Home background. */
function HomeClosingImage(): React.JSX.Element {
  return (
    <View style={styles.closing}>
      <View style={styles.artwork}>
        <Image
          source={require('../../../assets/North India’s Largest E-Summit.png')}
          style={styles.closingImage}
          resizeMode="contain"
          accessibilityLabel="North India's largest E-Summit"
        />
        <LinearGradient
          pointerEvents="none"
          colors={[colors.background, 'transparent', 'transparent', colors.background]}
          locations={[0, 0.22, 0.7, 1]}
          style={StyleSheet.absoluteFill}
        />
        <LinearGradient
          pointerEvents="none"
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          colors={[colors.background, 'transparent', 'transparent', colors.background]}
          locations={[0, 0.09, 0.91, 1]}
          style={StyleSheet.absoluteFill}
        />
      </View>
      <LogoBox size={38} style={styles.closingLogo} />
    </View>
  );
}

const styles = StyleSheet.create({
  padded: { paddingHorizontal: screenPadding },
  closing: { alignItems: 'center' },
  artwork: { width: '100%', aspectRatio: 8 / 3 },
  closingImage: { width: '100%', height: '100%' },
  closingLogo: { marginTop: -28, marginBottom: 12 },
});
