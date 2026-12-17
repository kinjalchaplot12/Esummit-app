/**
 * The Influencer Summit's action area (mobile-app-guide.md §9A.3, mobile-api-v1.md §16.6),
 * shown inside the event screen's registration card instead of Register.
 *   Top (creator status): signed out → Log in to apply / Create account; profile not done →
 *     Complete your profile; NONE + open → Apply as an influencer (sheet); NONE + closed →
 *     "Creator applications are closed."; PENDING → received + Withdraw application; APPROVED →
 *     "You're in: {category}", voting link with Copy / Share on WhatsApp / Copy message and a
 *     story tip; REJECTED / REMOVED → a short line.
 *   Bottom (the vote), after a thin line: OPEN → Vote now / Continue voting (with "You've
 *     voted in X of Y categories") / See the vote for creators taking part; SOON → "Voting
 *     opens on …"; results published → See the results.
 */

import React, { useState } from 'react';
import { Alert, Linking, StyleSheet, Text, View } from 'react-native';
import { router, usePathname } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { Check, Copy, MessageCircle } from 'lucide-react-native';
import { api } from '../../api/client';
import { SoftButton, TactileButton } from '../../components';
import { errorMessage } from '../../lib/errors';
import type { InfluencerSummitBox } from '../../lib/schemas';
import { colors, fontFamily, spacing } from '../../theme';
import { whatsAppShare } from '../ambassador/ambassadorModel';
import { InfluencerApplySheet } from './InfluencerApplySheet';
import { VOTE_HREF } from './influencerModel';

const istDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' });

export function InfluencerBox({
  slug,
  box,
  signedIn,
  onboarded,
  registrationOpen,
  reload,
}: {
  slug: string;
  box: InfluencerSummitBox;
  signedIn: boolean;
  onboarded: boolean;
  registrationOpen: boolean;
  reload: () => Promise<unknown>;
}): React.JSX.Element {
  const path = usePathname();
  const [applyOpen, setApplyOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const copy = async (what: string, text: string) => {
    await Clipboard.setStringAsync(text).catch(() => undefined);
    setCopied(what);
    setTimeout(() => setCopied((c) => (c === what ? null : c)), 2000);
  };
  const withdraw = () =>
    Alert.alert('Withdraw your application?', 'Your registration and application both go. You can apply again while applications are open.', [
      { text: 'Keep it', style: 'cancel' },
      {
        text: 'Withdraw',
        style: 'destructive',
        onPress: async () => {
          setBusy(true);
          try {
            await api.cancelRegistration(slug);
          } catch (err) {
            Alert.alert("Couldn't withdraw", errorMessage(err));
          } finally {
            await reload().catch(() => undefined);
            setBusy(false);
          }
        },
      },
    ]);

  let top: React.ReactNode;
  if (!signedIn) {
    top = (
      <>
        <Text style={styles.text}>Use the same account as the E-Summit website.</Text>
        <TactileButton label="Log in to apply" size="lg" fullWidth onPress={() => router.push({ pathname: '/(auth)/login', params: { next: path } })} />
        <SoftButton
          label="Create account"
          onPress={() => router.push({ pathname: '/(auth)/login', params: { mode: 'signup', next: path } })}
          fullWidth
        />
      </>
    );
  } else if (!onboarded) {
    top = <TactileButton label="Complete your profile" size="lg" fullWidth onPress={() => router.push('/complete-profile')} />;
  } else if (box.status === 'NONE') {
    top = registrationOpen ? (
      <TactileButton label="Apply as an influencer" size="lg" fullWidth onPress={() => setApplyOpen(true)} />
    ) : (
      <Text style={styles.text}>Creator applications are closed.</Text>
    );
  } else if (box.status === 'PENDING') {
    top = (
      <>
        <Text style={styles.strong}>Application received. We'll email you once the team has reviewed it.</Text>
        <Text style={styles.text}>You can't vote while you're taking part.</Text>
        <SoftButton label={busy ? 'Withdrawing…' : 'Withdraw application'} onPress={withdraw} disabled={busy} />
      </>
    );
  } else if (box.status === 'APPROVED' && box.influencer) {
    const inf = box.influencer;
    top = (
      <>
        <Text style={styles.strong}>You're in{inf.category?.name ? `: ${inf.category.name}` : ''}</Text>
        <Text style={styles.label}>Your voting link</Text>
        <Text style={styles.link} selectable>
          {inf.shareUrl}
        </Text>
        <View style={styles.row}>
          <SoftButton label={copied === 'link' ? 'Copied' : 'Copy link'} icon={copied === 'link' ? Check : Copy} onPress={() => void copy('link', inf.shareUrl)} />
          {inf.shareMessage ? (
            <SoftButton
              label="Share on WhatsApp"
              icon={MessageCircle}
              onPress={() => {
                const { app, web } = whatsAppShare(inf.shareMessage as string);
                void Linking.openURL(app).catch(() => Linking.openURL(web).catch(() => undefined));
              }}
            />
          ) : null}
          {inf.shareMessage ? (
            <SoftButton
              label={copied === 'msg' ? 'Copied' : 'Copy message'}
              icon={copied === 'msg' ? Check : Copy}
              onPress={() => void copy('msg', inf.shareMessage as string)}
            />
          ) : null}
        </View>
        {inf.storyText ? (
          <Text style={styles.text}>
            Tip: post a story with a link sticker to your voting link, and this caption: “{inf.storyText}”
          </Text>
        ) : null}
      </>
    );
  } else if (box.status === 'REJECTED') {
    top = <Text style={styles.text}>Your application wasn't selected this time.</Text>;
  } else {
    top = <Text style={styles.text}>You're no longer part of the Influencer Summit vote.</Text>;
  }

  const v = box.vote;
  const creator = box.status === 'PENDING' || box.status === 'APPROVED';
  let bottom: React.ReactNode = null;
  if (v?.resultsPublished) {
    bottom = <SoftButton label="See the results" onPress={() => router.push(VOTE_HREF)} fullWidth />;
  } else if (v?.state === 'OPEN') {
    bottom = (
      <>
        {!creator && v.votedCount > 0 ? (
          <Text style={styles.text}>
            You've voted in {v.votedCount} of {v.categoryCount} categories
          </Text>
        ) : null}
        <SoftButton
          label={creator ? 'See the vote' : v.votedCount > 0 ? 'Continue voting' : 'Vote now'}
          onPress={() => router.push(VOTE_HREF)}
          fullWidth
        />
      </>
    );
  } else if (v?.state === 'SOON' && v.opensAt) {
    bottom = <Text style={styles.text}>Voting opens on {istDate(v.opensAt)}</Text>;
  }

  return (
    <View style={styles.wrap}>
      {top}
      {bottom ? (
        <>
          <View style={styles.rule} />
          {bottom}
        </>
      ) : null}
      <InfluencerApplySheet
        visible={applyOpen}
        slug={slug}
        categories={box.categories}
        onClose={() => setApplyOpen(false)}
        onSent={() => {
          setApplyOpen(false);
          void reload();
          Alert.alert('Application sent', "We'll email you once the team has reviewed it.");
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing['3'] },
  text: { fontFamily: fontFamily.body, fontSize: 15, lineHeight: 22, color: colors.textSecondary },
  strong: { fontFamily: fontFamily.bodySemiBold, fontSize: 16, lineHeight: 23, color: colors.text },
  label: { fontFamily: fontFamily.bodyMedium, fontSize: 13, color: colors.textTertiary },
  link: { fontFamily: fontFamily.bodyMedium, fontSize: 15, color: colors.text },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing['2'] },
  rule: { height: 1, backgroundColor: colors.divider, marginVertical: spacing['1'] },
});
