/**
 * Emergency contacts — /help (opened from Profile and the Home quick link)
 *   Back button and title, then one surface list: each person's name, their position
 *   below it, and a round call button on the right that opens the phone's dialer.
 *
 *   The contacts come from the requested app-only table `AppEmergencyContact` via
 *   `GET /emergency-contacts` (docs/emergency-contacts-backend-request.md). Never
 *   hard-coded: until the server has the endpoint (or has no contacts) the screen shows
 *   "Contacts coming soon". Pull to refresh.
 */

import React from 'react';
import { Linking, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Phone, Siren } from 'lucide-react-native';
import { BackTitle, EmptyState, ErrorState, Skeleton } from '../src/components';
import { useEmergencyContactsQuery } from '../src/data/queries';
import type { EmergencyContact } from '../src/lib/schemas';
import { telUrl } from '../src/lib/phone';
import { usePullToRefresh } from '../src/lib/usePullToRefresh';
import { colors, fontFamily, iconStroke, radius, screenPadding, spacing } from '../src/theme';

const CALL_SIZE = 44;

export default function EmergencyContactsScreen(): React.JSX.Element {
  const query = useEmergencyContactsQuery();
  const { refreshing, onRefresh } = usePullToRefresh(query.refetch);

  let body: React.ReactNode;
  if (query.isPending) {
    body = (
      <View style={styles.list} accessibilityLabel="Loading contacts" accessibilityState={{ busy: true }}>
        {[0, 1, 2].map((i) => (
          <View key={i} style={[styles.row, i > 0 && styles.rowDivider]}>
            <View style={styles.text}>
              <Skeleton width="55%" height={15} />
              <Skeleton width="35%" height={12} />
            </View>
            <Skeleton width={CALL_SIZE} height={CALL_SIZE} borderRadius={CALL_SIZE / 2} />
          </View>
        ))}
      </View>
    );
  } else if (query.isError) {
    body = <ErrorState title="Could not load contacts" onRetry={() => void query.refetch()} />;
  } else if (query.data.length === 0) {
    body = (
      <View style={styles.empty}>
        <EmptyState
          icon={Siren}
          title="Contacts coming soon"
          message="Help desk, medical and security numbers for the summit will appear here."
        />
      </View>
    );
  } else {
    body = (
      <View style={styles.list}>
        {query.data.map((c, i) => (
          <ContactRow key={c.id} contact={c} first={i === 0} />
        ))}
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.accentText}
            colors={[colors.accentText]}
            progressBackgroundColor={colors.surface}
          />
        }
      >
        <BackTitle title="Emergency contacts" size={40} />
        <View style={styles.body}>{body}</View>
      </ScrollView>
    </SafeAreaView>
  );
}

function ContactRow({ contact: c, first }: { contact: EmergencyContact; first: boolean }): React.JSX.Element {
  const url = telUrl(c.phone);
  return (
    <View style={[styles.row, !first && styles.rowDivider]}>
      <View style={styles.text}>
        <Text style={styles.name}>{c.name}</Text>
        {c.position ? <Text style={styles.position}>{c.position}</Text> : null}
      </View>
      {url ? (
        <Pressable
          onPress={() => void Linking.openURL(url).catch(() => undefined)}
          accessibilityRole="button"
          accessibilityLabel={`Call ${c.name}`}
          accessibilityHint={c.phone}
          hitSlop={6}
          style={({ pressed }) => [styles.call, pressed && styles.callPressed]}
        >
          <Phone size={20} color={colors.text} strokeWidth={iconStroke} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, paddingBottom: spacing['10'], gap: spacing['5'] },
  body: { flex: 1, paddingHorizontal: screenPadding },
  empty: { flex: 1, justifyContent: 'center' },
  list: { backgroundColor: colors.surface, borderRadius: radius.list, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing['3'], paddingHorizontal: 16, paddingVertical: 14 },
  rowDivider: { borderTopWidth: 1, borderTopColor: colors.divider },
  text: { flex: 1, gap: 3 },
  name: { fontFamily: fontFamily.bodySemiBold, fontSize: 16, lineHeight: 22, color: colors.text },
  position: { fontFamily: fontFamily.body, fontSize: 14, lineHeight: 20, color: colors.textSecondary },
  call: {
    width: CALL_SIZE,
    height: CALL_SIZE,
    borderRadius: CALL_SIZE / 2,
    backgroundColor: colors.success,
    alignItems: 'center',
    justifyContent: 'center',
  },
  callPressed: { opacity: 0.8, transform: [{ scale: 0.96 }] },
});
