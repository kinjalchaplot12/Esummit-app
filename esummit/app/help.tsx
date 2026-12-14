/**
 * Emergency contacts — /help (opened from Profile and the Home quick link)
 *   Back button and title, then one surface list (radius 18): each contact's name,
 *   an optional line about it (hours, where it is), and a Call button.
 *
 *   The contacts come from the planned app-only `AppHelpContact` table, the rows with
 *   `isEmergency: true` (docs/app-admin-backend-request.md §3.7). There's no endpoint
 *   for it yet, and app-only content is never hard-coded, so `CONTACTS` is empty and
 *   the screen shows a "coming soon" state. When the endpoint exists, feed its
 *   emergency contacts in here, in displayOrder.
 */

import React from 'react';
import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Mail, MessageCircle, Phone, Siren } from 'lucide-react-native';
import { BackTitle, EmptyState, SoftButton } from '../src/components';
import { colors, fontFamily, radius, screenPadding, spacing } from '../src/theme';

/** The fields of `AppHelpContact` this screen shows. At least one of phone / whatsapp / email is set. */
interface EmergencyContact {
  id: string;
  label: string;
  description?: string | null;
  phone?: string | null;
  whatsapp?: string | null;
  email?: string | null;
}

const CONTACTS: EmergencyContact[] = [];

const open = (url: string) => Linking.openURL(url).catch(() => undefined);

export default function EmergencyContactsScreen(): React.JSX.Element {
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <BackTitle title="Emergency contacts" size={40} />
        <View style={styles.body}>
          {CONTACTS.length > 0 ? (
            <View style={styles.list}>
              {CONTACTS.map((c, i) => (
                <ContactRow key={c.id} contact={c} last={i === CONTACTS.length - 1} />
              ))}
            </View>
          ) : (
            <View style={styles.empty}>
              <EmptyState
                icon={Siren}
                title="Contacts coming soon"
                message="Help desk, medical and security numbers for the summit will appear here."
              />
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function ContactRow({ contact: c, last }: { contact: EmergencyContact; last: boolean }): React.JSX.Element {
  return (
    <View>
      <View style={styles.row}>
        <Text style={styles.name}>{c.label}</Text>
        {c.description ? <Text style={styles.description}>{c.description}</Text> : null}
        <View style={styles.actions}>
          {c.phone ? (
            <SoftButton
              label="Call"
              icon={Phone}
              onPress={() => open(`tel:${c.phone}`)}
              accessibilityLabel={`Call ${c.label}`}
            />
          ) : null}
          {c.whatsapp ? (
            <SoftButton
              label="WhatsApp"
              icon={MessageCircle}
              onPress={() => open(`https://wa.me/${c.whatsapp!.replace(/\D/g, '')}`)}
              accessibilityLabel={`Message ${c.label} on WhatsApp`}
            />
          ) : null}
          {c.email ? (
            <SoftButton
              label="Email"
              icon={Mail}
              onPress={() => open(`mailto:${c.email}`)}
              accessibilityLabel={`Email ${c.label}`}
            />
          ) : null}
        </View>
      </View>
      {!last && <View style={styles.divider} />}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, paddingBottom: spacing['10'], gap: spacing['5'] },
  body: { flex: 1, paddingHorizontal: screenPadding },
  empty: { flex: 1, justifyContent: 'center' },
  list: { backgroundColor: colors.surface, borderRadius: radius.list, overflow: 'hidden' },
  row: { padding: spacing['4'], gap: spacing['1'] },
  name: { fontFamily: fontFamily.bodySemiBold, fontSize: 16, lineHeight: 22, color: colors.text },
  description: { fontFamily: fontFamily.body, fontSize: 14, lineHeight: 20, color: colors.textSecondary },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing['2'], marginTop: spacing['2'] },
  divider: { height: 1, backgroundColor: colors.divider, marginLeft: spacing['4'] },
});
