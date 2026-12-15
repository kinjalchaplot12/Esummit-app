/**
 * Investors — /investors (GET /investors, mobile-api-v1.md §6.6, since 1.16.0)
 *   This year's investors and "Past investors" (isPast), in the organisers' order.
 *   Tap an investor for their bio and LinkedIn.
 */

import React from 'react';
import { BadgeIndianRupee } from 'lucide-react-native';
import { useInvestorsQuery } from '../src/data/queries';
import { PeopleScreen } from '../src/features/people/PeopleScreen';

export default function InvestorsScreen(): React.JSX.Element {
  const query = useInvestorsQuery();
  return (
    <PeopleScreen
      title="Investors"
      pastLabel="Past investors"
      emptyIcon={BadgeIndianRupee}
      emptyTitle="No investors available"
      query={query}
    />
  );
}
