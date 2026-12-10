/**
 * CampusMap — a real, interactive map (react-native-maps) with the venue pins.
 *
 *   - Android: Google Maps, dark-styled to match the app. iOS: Apple Maps in dark mode.
 *   - Pins sit at venue.lat / lng and keep the app's own pin design
 *     (purple circle; the selected one is Lavender with a white ring).
 *   - Pinch, pan and double-tap zoom are the map's own gestures.
 *   - `focus` animates the map to centre a venue (used when opened from Event Detail).
 *
 * Expo Go needs no API key. A development or store build needs the
 * `react-native-maps` config plugin with `androidGoogleMapsApiKey` (not added yet).
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE, type MapStyleElement, type Region } from 'react-native-maps';
import { MapPin } from 'lucide-react-native';
import type { Venue } from '../../data/types';
import { colors, durations, minTouchTarget, palette, radius } from '../../theme';

const PIN_SIZE = 34;
const PIN_SIZE_SELECTED = 44;

/** Span (degrees) when centring one venue: about a few buildings across. */
const FOCUS_DELTA = 0.004;
/** Smallest span for the opening view, so a lone venue isn't shown at street level. */
const MIN_DELTA = 0.006;
const ANIM_MS = durations.normal * 1.4;

export interface MapFocus {
  venueId: string;
  /** Changes on every request so focusing the same venue twice still animates. */
  key: number;
}

interface CampusMapProps {
  venues: Venue[];
  selectedId: string | null;
  onSelect: (venueId: string) => void;
  focus?: MapFocus | null;
  /** Accessibility label per pin, e.g. "Venue Name 1, 3 events". */
  pinLabel?: (venue: Venue) => string;
}

export function CampusMap({ venues, selectedId, onSelect, focus, pinLabel }: CampusMapProps) {
  const mapRef = useRef<MapView>(null);
  const initialRegion = useMemo(() => regionAround(venues), [venues]);

  // Centre a venue when asked to from outside.
  useEffect(() => {
    if (!focus) return;
    const venue = venues.find((v) => v.id === focus.venueId);
    if (!venue) return;
    mapRef.current?.animateToRegion(
      { latitude: venue.lat, longitude: venue.lng, latitudeDelta: FOCUS_DELTA, longitudeDelta: FOCUS_DELTA },
      ANIM_MS,
    );
    // Only re-run for a new request.
  }, [focus?.key]);

  return (
    <View style={styles.frame}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        // Google on Android (Expo Go ships it); Apple Maps on iOS needs no key at all.
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
        customMapStyle={DARK_MAP_STYLE}
        userInterfaceStyle="dark"
        initialRegion={initialRegion}
        showsPointsOfInterests={false}
        showsBuildings
        showsCompass={false}
        toolbarEnabled={false}
        pitchEnabled={false}
        loadingEnabled
        loadingBackgroundColor={colors.card}
        loadingIndicatorColor={colors.accent}
      >
        {venues.map((v) => (
          <VenuePin
            key={v.id}
            venue={v}
            selected={v.id === selectedId}
            onPress={() => onSelect(v.id)}
            label={pinLabel ? pinLabel(v) : v.name}
          />
        ))}
      </MapView>
    </View>
  );
}

// ─── Pin ──────────────────────────────────────────────────────────────────────

interface VenuePinProps {
  venue: Venue;
  selected: boolean;
  onPress: () => void;
  label: string;
}

function VenuePin({ venue, selected, onPress, label }: VenuePinProps) {
  // Android draws custom markers as bitmaps: track view changes only briefly after
  // the look changes, then stop (tracking all the time makes the map stutter).
  const [tracking, setTracking] = useState(true);
  useEffect(() => {
    setTracking(true);
    const t = setTimeout(() => setTracking(false), 600);
    return () => clearTimeout(t);
  }, [selected]);

  const size = selected ? PIN_SIZE_SELECTED : PIN_SIZE;

  return (
    <Marker
      coordinate={{ latitude: venue.lat, longitude: venue.lng }}
      anchor={{ x: 0.5, y: 0.5 }}
      onPress={onPress}
      tracksViewChanges={tracking}
      zIndex={selected ? 2 : 1}
    >
      <View
        style={styles.pinTouch}
        accessible
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ selected }}
      >
        <View
          style={[
            styles.pin,
            { width: size, height: size, borderRadius: size / 2 },
            selected && styles.pinSelected,
          ]}
        >
          <MapPin
            size={selected ? 22 : 18}
            color={selected ? colors.onAccent : colors.onPrimary}
            strokeWidth={2.25}
          />
        </View>
      </View>
    </Marker>
  );
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** A region that shows every venue with some margin. */
function regionAround(venues: Venue[]): Region {
  if (!venues.length) {
    // MNIT Jaipur, if there are no venues yet.
    return { latitude: 26.8634, longitude: 75.8108, latitudeDelta: MIN_DELTA, longitudeDelta: MIN_DELTA };
  }
  const lats = venues.map((v) => v.lat);
  const lngs = venues.map((v) => v.lng);
  const [minLat, maxLat, minLng, maxLng] = [Math.min(...lats), Math.max(...lats), Math.min(...lngs), Math.max(...lngs)];
  return {
    latitude: (minLat + maxLat) / 2,
    longitude: (minLng + maxLng) / 2,
    latitudeDelta: Math.max((maxLat - minLat) * 1.6, MIN_DELTA),
    longitudeDelta: Math.max((maxLng - minLng) * 1.6, MIN_DELTA),
  };
}

/** Google Maps style in the app's palette (Android only; iOS uses Apple's dark mode). */
const DARK_MAP_STYLE: MapStyleElement[] = [
  { elementType: 'geometry', stylers: [{ color: palette.card }] },
  { elementType: 'labels.text.fill', stylers: [{ color: palette.muted }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: palette.black }] },
  { featureType: 'landscape.man_made', elementType: 'geometry', stylers: [{ color: palette.surfaceAlt }] },
  { featureType: 'poi', elementType: 'geometry', stylers: [{ color: palette.surfaceAlt }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#1B2A22' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: palette.cardBorder }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: palette.black }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: palette.indigoInk }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: palette.black }] },
];

const styles = StyleSheet.create({
  frame: {
    flex: 1,
    overflow: 'hidden',
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.card,
  },
  pinTouch: {
    width: minTouchTarget,
    height: minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pin: {
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.transparent,
  },
  pinSelected: { backgroundColor: colors.accent, borderColor: colors.white },
});
