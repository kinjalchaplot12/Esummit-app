/**
 * Why the person can't vote right now (`me.block`, §16.1), with its action:
 * SIGN_IN → log in and come back; EMAIL_NOT_VERIFIED → resend the link; ONBOARDING →
 * complete the profile; INFLUENCER and VOTING_CLOSED → no action.
 */

import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router, usePathname } from 'expo-router';
import { api } from '../../api/client';
import { SoftButton } from '../../components';
import { errorMessage } from '../../lib/errors';
import type { InfluencerMe } from '../../lib/schemas';
import { selectUser, useAuthStore } from '../../store/authStore';
import { colors, fontFamily, radius, spacing } from '../../theme';

export function VoteBlockNote({ me }: { me: InfluencerMe }): React.JSX.Element | null {
  const user = useAuthStore(selectUser);
  const path = usePathname();
  const [sent, setSent] = useState<string | null>(null);
  if (me.canVote || !me.block) return null;
  let action: React.ReactNode = null;
  if (me.block === 'SIGN_IN') {
    action = <SoftButton label="Log in" onPress={() => router.push({ pathname: '/(auth)/login', params: { next: path } })} />;
  } else if (me.block === 'ONBOARDING') {
    action = <SoftButton label="Complete your profile" onPress={() => router.push('/complete-profile')} />;
  } else if (me.block === 'EMAIL_NOT_VERIFIED' && user?.email) {
    action = (
      <SoftButton
        label="Resend the link"
        onPress={() =>
          void api
            .resendVerification(user.email)
            .then((r) => setSent(r.message))
            .catch((e) => setSent(errorMessage(e)))
        }
      />
    );
  }
  return (
    <View style={styles.note}>
      <Text style={styles.text}>{me.blockMessage ?? "You can't vote right now."}</Text>
      {sent ? <Text style={styles.sent}>{sent}</Text> : null}
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  note: { backgroundColor: colors.surface, borderRadius: radius.list, padding: 16, gap: spacing['3'], alignItems: 'flex-start' },
  text: { fontFamily: fontFamily.bodyMedium, fontSize: 15, lineHeight: 22, color: colors.text },
  sent: { fontFamily: fontFamily.body, fontSize: 13, lineHeight: 19, color: colors.textSecondary },
});
