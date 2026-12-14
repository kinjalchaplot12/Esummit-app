/**
 * Campus places (Map tab): links into Google Maps, category labels and icons,
 * and VenueRow — one row of the places list: the category icon (or the place's
 * photo), the name, the description (else the category), and a directions button.
 *
 * Tapping a row opens the phone's Google Maps on the place's coordinates, like a
 * shared location in WhatsApp. No map SDK or API key is needed. The Navigation
 * button opens Google Maps with a route to the place (app-data-guide.md §6).
 */

import React from 'react';
import { Image, Linking, StyleSheet, Text, View } from 'react-native';
import {
  Banknote,
  BedDouble,
  Cross,
  DoorOpen,
  Landmark,
  LifeBuoy,
  MapPin,
  Navigation,
  SquareParking,
  Toilet,
  UtensilsCrossed,
  type LucideIcon,
} from 'lucide-react-native';
import { IconButton, PressableScale } from '../../components';
import type { CampusLocation, LocationCategory } from '../../lib/schemas';
import { colors, fontFamily, iconStroke, radius } from '../../theme';

/** Shows a pin at the place. Opens the Google Maps app if installed, otherwise the browser. */
export function locationUrl(place: CampusLocation): string {
  return `https://www.google.com/maps/search/?api=1&query=${place.latitude},${place.longitude}`;
}

/** Route from the person's location to the place. */
export function directionsUrl(place: CampusLocation): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${place.latitude},${place.longitude}`;
}

export const CATEGORY_LABEL: Record<LocationCategory, string> = {
  HOSTEL: 'Hostel',
  VENUE: 'Venue',
  FOOD: 'Food',
  PARKING: 'Parking',
  HELP_DESK: 'Help desk',
  MEDICAL: 'Medical',
  WASHROOM: 'Washroom',
  ATM: 'ATM',
  GATE: 'Gate',
  OTHER: 'Other',
};

export const CATEGORY_ICON: Record<LocationCategory, LucideIcon> = {
  VENUE: Landmark,
  FOOD: UtensilsCrossed,
  HELP_DESK: LifeBuoy,
  MEDICAL: Cross,
  HOSTEL: BedDouble,
  PARKING: SquareParking,
  WASHROOM: Toilet,
  ATM: Banknote,
  GATE: DoorOpen,
  OTHER: MapPin,
};

const open = (url: string) => {
  Linking.openURL(url).catch(() => undefined);
};

const PHOTO = 40;
/** Row padding + icon + gap: the divider starts under the text. */
const DIVIDER_INSET = 16 + 20 + 14;

/** Memoised: the list re-renders on every search keystroke. */
export const VenueRow = React.memo(function VenueRow({ place, last }: { place: CampusLocation; last: boolean }) {
  const Icon = CATEGORY_ICON[place.category];
  const category = CATEGORY_LABEL[place.category];

  return (
    <PressableScale
      onPress={() => open(locationUrl(place))}
      accessibilityRole="button"
      accessibilityLabel={`${place.name}, ${category}${place.description ? `, ${place.description}` : ''}. Open in Google Maps`}
      style={styles.row}
    >
      {!last ? <View pointerEvents="none" style={styles.divider} /> : null}
      {place.imageUrl ? (
        <Image source={{ uri: place.imageUrl }} style={styles.photo} resizeMode="cover" />
      ) : (
        <Icon size={20} color={colors.accent} strokeWidth={iconStroke} />
      )}
      <View style={styles.text}>
        <Text style={styles.name} numberOfLines={1}>
          {place.name}
        </Text>
        <Text style={styles.description} numberOfLines={1}>
          {place.description ?? category}
        </Text>
      </View>
      <IconButton
        icon={Navigation}
        onPress={() => open(directionsUrl(place))}
        accessibilityLabel={`Directions to ${place.name} in Google Maps`}
      />
    </PressableScale>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 68,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  divider: {
    position: 'absolute',
    left: DIVIDER_INSET,
    right: 0,
    bottom: 0,
    height: 1,
    backgroundColor: colors.divider,
  },
  /** A photo, when the place has one, takes the icon's spot. */
  photo: { width: PHOTO, height: PHOTO, borderRadius: radius.md, marginVertical: -10 },
  text: { flex: 1, gap: 2 },
  name: { fontFamily: fontFamily.bodySemiBold, fontSize: 15, color: colors.text },
  description: {
    fontFamily: fontFamily.body,
    fontSize: 13,
    lineHeight: 18,
    color: colors.textSecondary,
  },
});
