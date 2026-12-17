/**
 * Contact us — /contact (mobile-app-guide.md §9B, mobile-api-v1.md §17).
 * Opened from Profile → Contact us and from the sign-in screen.
 *
 *   Form: Your name, Email (read-only when signed in: "Your account's email. We'll reply
 *     here."), Phone (optional), What is it about? (topics from GET /contact, as chips),
 *     Your message (10–3000, with a counter), Send message. Signed in: name and phone are
 *     pre-filled and the token is sent. Errors show above the form.
 *   Sent: "Message sent. We've emailed a confirmation to {replyTo}, and the E-Summit ’27
 *     team will reply to that address." + Send another message.
 *   Below: "We use these details only to reply to you." + Privacy notice link.
 *   Our team: people from GET /contact grouped by category (contactModel.ts): heads as
 *     full cards, then managers as smaller cards; only the details that aren't null
 *     (email → mail app, phone → WhatsApp, LinkedIn). Left out when there are no people.
 */

import React, { useEffect, useMemo, useState } from 'react';
import { Image, Linking, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { CircleCheck, Linkedin, Mail, MessageCircle } from 'lucide-react-native';
import { api } from '../src/api/client';
import { BackTitle, Chip, ErrorState, Input, KeyboardScrollView, Skeleton, SoftButton, TactileButton } from '../src/components';
import ENV from '../src/config/env';
import { contactProblems, groupContactPeople, whatsAppUrl } from '../src/features/contact/contactModel';
import { AppApiError, errorMessage, fieldErrors } from '../src/lib/errors';
import type { ContactPerson } from '../src/lib/schemas';
import { selectUser, useAuthStore } from '../src/store/authStore';
import { colors, fontFamily, iconStroke, radius, screenPadding, spacing } from '../src/theme';

const MESSAGE_MAX = 3000;

export default function ContactScreen(): React.JSX.Element {
  const user = useAuthStore(selectUser);
  const info = useQuery({ queryKey: ['contact'], queryFn: () => api.getContact() });
  const groups = useMemo(() => groupContactPeople(info.data?.people ?? []), [info.data?.people]);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <KeyboardScrollView style={styles.flex} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <BackTitle title="Contact us" size={40} />
        <View style={styles.body}>
          {info.isPending ? (
            <View style={styles.gap}>
              <Skeleton height={58} borderRadius={16} />
              <Skeleton height={58} borderRadius={16} />
              <Skeleton height={140} borderRadius={16} />
            </View>
          ) : info.isError ? (
            <ErrorState title="Could not load the form" onRetry={() => void info.refetch()} />
          ) : (
            <ContactForm key={user?.id ?? 'guest'} topics={info.data.topics} />
          )}

          {groups.length > 0 ? (
            <View style={styles.team}>
              {groups.map((g) => (
                <View key={g.title} style={styles.group}>
                  <Text style={styles.groupTitle} accessibilityRole="header">
                    {g.title}
                  </Text>
                  {g.heads.map((p) => (
                    <PersonCard key={p.id} person={p} />
                  ))}
                  {g.managers.map((p) => (
                    <PersonCard key={p.id} person={p} small />
                  ))}
                </View>
              ))}
            </View>
          ) : null}
        </View>
      </KeyboardScrollView>
    </SafeAreaView>
  );
}

function ContactForm({ topics }: { topics: { key: string; label: string }[] }) {
  const user = useAuthStore(selectUser);
  const signedIn = !!user;
  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState(user?.phoneNumber ?? '');
  const [topic, setTopic] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    // Topics can change on the server: drop a choice that's no longer offered.
    if (topic && !topics.some((t) => t.key === topic)) setTopic(null);
  }, [topics, topic]);

  if (sentTo !== null) {
    return (
      <View style={styles.sent} accessibilityLiveRegion="polite">
        <CircleCheck size={28} color={colors.success} strokeWidth={iconStroke} />
        <Text style={styles.sentText}>
          {sentTo
            ? `Message sent. We've emailed a confirmation to ${sentTo}, and the E-Summit ’27 team will reply to that address.`
            : 'Message sent. The E-Summit ’27 team will reply by email.'}
        </Text>
        <SoftButton
          label="Send another message"
          onPress={() => {
            setSentTo(null);
            setMessage('');
            setTopic(null);
          }}
        />
      </View>
    );
  }

  const send = async () => {
    if (busy) return;
    const problems = contactProblems({ name, email, phone, topic, message, signedIn });
    setErrors(problems);
    setError(null);
    if (Object.keys(problems).length > 0) return;
    setBusy(true);
    try {
      const res = await api.sendContact({
        name: name.trim(),
        ...(signedIn ? {} : { email: email.trim() }),
        ...(phone.trim() ? { phone: phone.trim() } : {}),
        topic: topic as string,
        message: message.trim(),
      });
      setSentTo(res.replyTo ?? (signedIn ? user?.email ?? '' : email.trim()));
    } catch (err) {
      if (err instanceof AppApiError && err.code === 'RATE_LIMIT_EXCEEDED') {
        setError("You've sent several messages already. Please wait a while before sending another.");
      } else {
        const fields = fieldErrors(err);
        if (Object.keys(fields).length > 0) setErrors(fields);
        setError(errorMessage(err, 'Could not send your message. Please try again.'));
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.gap}>
      {error ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
      <Input label="Your name" value={name} onChangeText={setName} error={errors.name} autoCapitalize="words" maxLength={100} />
      {signedIn ? (
        <View style={styles.readOnly}>
          <Text style={styles.readOnlyLabel}>Email</Text>
          <Text style={styles.readOnlyValue}>{user?.email}</Text>
          <Text style={styles.hint}>Your account's email. We'll reply here.</Text>
        </View>
      ) : (
        <Input
          label="Email"
          value={email}
          onChangeText={setEmail}
          error={errors.email}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          maxLength={254}
        />
      )}
      <Input
        label="Phone (optional)"
        value={phone}
        onChangeText={setPhone}
        error={errors.phone}
        keyboardType="phone-pad"
        maxLength={20}
      />
      <View style={styles.topics}>
        <Text style={styles.label}>What is it about?</Text>
        <View style={styles.chips}>
          {topics.map((t) => (
            <Chip key={t.key} label={t.label} selected={topic === t.key} onPress={() => setTopic(t.key)} />
          ))}
        </View>
        {errors.topic ? <Text style={styles.fieldError}>{errors.topic}</Text> : null}
      </View>
      <View style={styles.topics}>
        <Text style={styles.label}>Your message</Text>
        <TextInput
          value={message}
          onChangeText={setMessage}
          multiline
          maxLength={MESSAGE_MAX}
          placeholder="How can we help?"
          placeholderTextColor={colors.textTertiary}
          accessibilityLabel="Your message"
          style={[styles.message, errors.message ? styles.messageError : null]}
        />
        {errors.message ? <Text style={styles.fieldError}>{errors.message}</Text> : null}
      </View>
      <Text style={styles.counter}>
        {message.trim().length} / {MESSAGE_MAX}
      </Text>
      <TactileButton label="Send message" size="lg" fullWidth loading={busy} onPress={() => void send()} />
      <Text style={styles.hint}>
        We use these details only to reply to you.{' '}
        <Text style={styles.link} accessibilityRole="link" onPress={() => void Linking.openURL(ENV.PRIVACY_URL)}>
          Privacy notice
        </Text>
      </Text>
    </View>
  );
}

function PersonCard({ person: p, small = false }: { person: ContactPerson; small?: boolean }) {
  const wa = p.phone ? whatsAppUrl(p.phone) : null;
  const open = (url: string) => void Linking.openURL(url).catch(() => undefined);
  const size = small ? 40 : 56;
  return (
    <View style={[styles.card, small && styles.cardSmall]}>
      <View style={styles.cardTop}>
        {p.photoUrl ? (
          <Image source={{ uri: p.photoUrl }} style={{ width: size, height: size, borderRadius: size / 2 }} />
        ) : (
          <View style={[styles.initial, { width: size, height: size, borderRadius: size / 2 }]}>
            <Text style={[styles.initialText, small && styles.initialSmall]}>{p.name.trim().charAt(0).toUpperCase()}</Text>
          </View>
        )}
        <View style={styles.cardText}>
          <Text style={[styles.name, small && styles.nameSmall]}>{p.name}</Text>
          {p.roleTitle ? <Text style={styles.role}>{p.roleTitle}</Text> : null}
        </View>
      </View>
      {p.email || wa || p.linkedinUrl ? (
        <View style={styles.actions}>
          {p.email ? (
            <Action icon={Mail} label="Email" a11y={`Email ${p.name}`} onPress={() => open(`mailto:${p.email}`)} />
          ) : null}
          {wa ? <Action icon={MessageCircle} label="WhatsApp" a11y={`WhatsApp ${p.name}`} onPress={() => open(wa)} /> : null}
          {p.linkedinUrl ? (
            <Action icon={Linkedin} label="LinkedIn" a11y={`Open ${p.name}'s LinkedIn`} onPress={() => open(p.linkedinUrl as string)} />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

function Action({
  icon: Icon,
  label,
  a11y,
  onPress,
}: {
  icon: typeof Mail;
  label: string;
  a11y: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      style={({ pressed }) => [styles.action, pressed && styles.pressed]}
    >
      <Icon size={16} color={colors.accent} strokeWidth={iconStroke} />
      <Text style={styles.actionText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  content: { flexGrow: 1, paddingBottom: spacing['10'], gap: spacing['5'] },
  body: { paddingHorizontal: screenPadding, gap: spacing['8'] },
  gap: { gap: spacing['4'] },
  error: { fontFamily: fontFamily.body, fontSize: 14, lineHeight: 20, color: colors.danger },
  fieldError: { fontFamily: fontFamily.body, fontSize: 13, color: colors.danger },
  readOnly: { backgroundColor: colors.surface, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 12, gap: 2 },
  readOnlyLabel: { fontFamily: fontFamily.bodyMedium, fontSize: 12, color: colors.textTertiary },
  readOnlyValue: { fontFamily: fontFamily.bodyMedium, fontSize: 16, color: colors.text },
  label: { fontFamily: fontFamily.bodySemiBold, fontSize: 15, color: colors.text },
  topics: { gap: spacing['2'] },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing['2'] },
  message: {
    minHeight: 140,
    textAlignVertical: 'top',
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.transparent,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 14,
    fontFamily: fontFamily.body,
    fontSize: 16,
    lineHeight: 22,
    color: colors.text,
  },
  messageError: { borderColor: colors.danger },
  counter: { alignSelf: 'flex-end', fontFamily: fontFamily.body, fontSize: 12, color: colors.textTertiary, marginTop: -8 },
  hint: { fontFamily: fontFamily.body, fontSize: 13, lineHeight: 19, color: colors.textTertiary },
  link: { color: colors.accentText, textDecorationLine: 'underline' },
  sent: { backgroundColor: colors.surface, borderRadius: radius.list, padding: 18, gap: spacing['3'], alignItems: 'flex-start' },
  sentText: { fontFamily: fontFamily.bodyMedium, fontSize: 16, lineHeight: 23, color: colors.text },
  team: { gap: spacing['6'] },
  group: { gap: spacing['3'] },
  groupTitle: { fontFamily: fontFamily.bodySemiBold, fontSize: 18, color: colors.text },
  card: { backgroundColor: colors.surface, borderRadius: radius.list, padding: 16, gap: spacing['3'] },
  cardSmall: { padding: 12, marginHorizontal: spacing['4'] },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: spacing['3'] },
  cardText: { flex: 1, gap: 2 },
  initial: { backgroundColor: colors.surfaceRaised, alignItems: 'center', justifyContent: 'center' },
  initialText: { fontFamily: fontFamily.bodySemiBold, fontSize: 22, color: colors.accent },
  initialSmall: { fontSize: 16 },
  name: { fontFamily: fontFamily.bodySemiBold, fontSize: 16, lineHeight: 22, color: colors.text },
  nameSmall: { fontSize: 14, lineHeight: 20 },
  role: { fontFamily: fontFamily.body, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing['2'] },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: colors.surfaceRaised,
  },
  actionText: { fontFamily: fontFamily.bodyMedium, fontSize: 13, color: colors.text },
  pressed: { opacity: 0.8 },
});
