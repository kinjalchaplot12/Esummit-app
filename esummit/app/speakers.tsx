/**
 * Speakers — /speakers (GET /speakers, mobile-api-v1.md §6.1)
 *   This year's speakers and "Past speakers" (isPast), in the organisers' order.
 *   Tap a speaker for their bio, talk and LinkedIn.
 */

import React from 'react';
import { Mic } from 'lucide-react-native';
import { useSpeakersQuery } from '../src/data/queries';
import { PeopleScreen } from '../src/features/people/PeopleScreen';

export default function SpeakersScreen(): React.JSX.Element {
  const query = useSpeakersQuery();
  return (
    <PeopleScreen
      title="Speakers"
      pastLabel="Past speakers"
      emptyIcon={Mic}
      emptyTitle="No speakers available"
      query={query}
    />
  );
}
