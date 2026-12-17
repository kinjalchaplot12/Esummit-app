/**
 * Hostel bed (mobile-app-guide.md §7, mobile-api-v1.md §12.7): block, location, check-in /
 * check-out dates, room ("Room to be assigned" until set) and the booking reference.
 * Booked and cancelled on the website; hidden when there's no booking.
 */

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BedDouble } from 'lucide-react-native';
import type { Accommodation } from '../../lib/schemas';
import { colors, fontFamily, iconStroke, radius, spacing } from '../../theme';

type Booking = NonNullable<Accommodation['booking']>;

const STATUS: Record<string, string> = {
  PENDING: 'Not checked in yet',
  CHECKED_IN: 'Checked in',
  CHECKED_OUT: 'Checked out',
};

/** "14 Jan" in India time, from an ISO date. */
function shortDate(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' });
}

export function HostelCard({ booking: b }: { booking: Booking }): React.JSX.Element {
  const inDate = shortDate(b.block.checkInDate);
  const outDate = shortDate(b.block.checkOutDate);
  const rows: [string, string][] = [
    ['Block', b.block.name],
    ...(b.block.location ? ([['Location', b.block.location]] as [string, string][]) : []),
    ...(inDate || outDate ? ([['Dates', `${inDate ?? '?'} to ${outDate ?? '?'}`]] as [string, string][]) : []),
    ['Room', b.roomNumber ?? 'Room to be assigned'],
    ...(b.checkInStatus && STATUS[b.checkInStatus] ? ([['Status', STATUS[b.checkInStatus]]] as [string, string][]) : []),
    ['Booking', b.bookingReference],
  ];
  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <BedDouble size={22} color={colors.accent} strokeWidth={iconStroke} />
        <Text style={styles.title}>Your hostel bed</Text>
      </View>
      {rows.map(([label, value]) => (
        <View key={label} style={styles.row}>
          <Text style={styles.label}>{label}</Text>
          <Text style={styles.value}>{value}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radius.list, padding: 18, gap: 10 },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing['2'], marginBottom: 4 },
  title: { fontFamily: fontFamily.bodySemiBold, fontSize: 17, color: colors.text },
  row: { flexDirection: 'row', alignItems: 'baseline', gap: 12 },
  label: { width: 72, fontFamily: fontFamily.body, fontSize: 13, color: colors.textTertiary },
  value: { flex: 1, fontFamily: fontFamily.bodyMedium, fontSize: 15, lineHeight: 21, color: colors.text },
});
