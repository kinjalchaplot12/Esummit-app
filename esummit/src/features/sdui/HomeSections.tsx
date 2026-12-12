/**
 * HomeSections — draws the server-driven section list, one known component
 * per section `type`. Unknown types never reach here (the schema drops them).
 */

import React from 'react';
import { CountdownCard } from '../home/CountdownCard';
import { HappeningNow } from '../home/HappeningNow';
import { QuickLinks } from '../home/QuickLinks';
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
      return <Welcome />;
    case 'countdown':
      return <CountdownCard />;
    case 'quickLinks':
      return <QuickLinks />;
    case 'happeningNow':
      return <HappeningNow />;
    case 'investors':
      return <InvestorsShowcase />;
    case 'speakers':
      return <SpeakersShowcase />;
    case 'sponsors':
      return <SponsorsShowcase />;
    case 'banner':
      return <AnnouncementBanner section={section} onDismiss={onDismiss} />;
    case 'cta':
      return <CtaCard section={section} />;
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
