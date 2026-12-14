/**
 * EntrySheet — bottom sheet for the inputs an entry needs (mobile-app-guide.md §5.4–5.5):
 *   register  Founders' 10 solo entry: startup details only
 *   create    team name (+ startup details for Founders' 10)
 *   join      6-character join code
 * Client checks mirror the server's rules; the server still decides, and its
 * message (or per-field messages) is shown inside the sheet.
 */

import React, { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Checkbox, Input, KeyboardScrollView, TactileButton } from '../../components';
import { errorMessage, fieldErrors } from '../../lib/errors';
import { CIN_RE, type StartupDetailsInput } from '../../lib/schemas';
import { colors, fontFamily, minTouchTarget, radius, screenPadding, spacing } from '../../theme';

export type EntryKind = 'register' | 'create' | 'join';

export interface EntryValues {
  teamName?: string;
  joinCode?: string;
  startup?: StartupDetailsInput;
}

interface Props {
  kind: EntryKind | null;
  eventTitle: string;
  asksStartupDetails: boolean;
  onClose: () => void;
  /** Throws on failure (AppApiError); the sheet shows the message. */
  onSubmit: (values: EntryValues) => Promise<void>;
}

type Field = 'teamName' | 'joinCode' | 'companyName' | 'startupName' | 'cin' | 'privateLimited';
type Errors = Partial<Record<Field, string>>;

const EMPTY = { teamName: '', joinCode: '', companyName: '', startupName: '', cin: '', privateLimited: false };

const TITLES: Record<EntryKind, string> = {
  register: 'Your startup',
  create: 'Create a team',
  join: 'Join a team',
};

/** Server field paths → this sheet's fields. */
const SERVER_FIELDS: Record<string, Field> = {
  name: 'teamName',
  joinCode: 'joinCode',
  'startup.companyName': 'companyName',
  'startup.startupName': 'startupName',
  'startup.cin': 'cin',
  'startup.privateLimited': 'privateLimited',
};

export function EntrySheet({ kind, eventTitle, asksStartupDetails, onClose, onSubmit }: Props) {
  const insets = useSafeAreaInsets();
  const [v, setV] = useState(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (kind) {
      setV(EMPTY);
      setErrors({});
      setFormError(null);
    }
  }, [kind]);

  if (!kind) return null;
  const withStartup = asksStartupDetails && kind !== 'join';

  const set = <K extends keyof typeof EMPTY>(field: K) => (value: (typeof EMPTY)[K]) => {
    setV((s) => ({ ...s, [field]: value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  };

  const validate = (): Errors => {
    const e: Errors = {};
    if (kind === 'create') {
      const n = v.teamName.trim();
      if (n.length < 2 || n.length > 50) e.teamName = 'Team name must be 2–50 characters.';
    }
    if (kind === 'join' && v.joinCode.trim().length !== 6) e.joinCode = 'Join codes have 6 characters.';
    if (withStartup) {
      if (v.companyName.trim().length < 2) e.companyName = 'Enter the company name.';
      if (v.startupName.trim().length < 2) e.startupName = 'Enter the startup name.';
      if (!CIN_RE.test(v.cin.trim().toUpperCase()))
        e.cin = 'Enter the 21-character CIN of a private limited company.';
      if (!v.privateLimited) e.privateLimited = 'Please confirm this to continue.';
    }
    return e;
  };

  const submit = async () => {
    const e = validate();
    setErrors(e);
    setFormError(null);
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      await onSubmit({
        teamName: kind === 'create' ? v.teamName.trim() : undefined,
        joinCode: kind === 'join' ? v.joinCode.trim().toUpperCase() : undefined,
        startup: withStartup
          ? {
              companyName: v.companyName.trim(),
              startupName: v.startupName.trim(),
              cin: v.cin.trim().toUpperCase(),
              privateLimited: true,
            }
          : undefined,
      });
    } catch (err) {
      const byField = fieldErrors(err);
      const mapped: Errors = {};
      for (const [path, msg] of Object.entries(byField)) {
        const f = SERVER_FIELDS[path];
        if (f) mapped[f] = msg;
      }
      setErrors(mapped);
      if (!Object.keys(mapped).length) setFormError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const submitLabel = kind === 'create' ? 'Create team' : kind === 'join' ? 'Join team' : 'Register';

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={busy ? undefined : onClose} accessibilityRole="button" accessibilityLabel="Close" />
      <View style={styles.sheetWrap} pointerEvents="box-none">
        <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing['4'] }]}>
          <KeyboardScrollView style={styles.scroll} contentContainerStyle={styles.body}>
            <View style={styles.handle} />
            <Text maxFontSizeMultiplier={1.3} style={styles.title} accessibilityRole="header">
              {TITLES[kind]}
            </Text>
            <Text style={styles.subtitle}>{eventTitle}</Text>

            {kind === 'create' ? (
              <Input
                label="Team name"
                placeholder="e.g. Team Rocket"
                value={v.teamName}
                onChangeText={set('teamName')}
                error={errors.teamName}
                maxLength={50}
                autoCapitalize="words"
              />
            ) : null}

            {kind === 'join' ? (
              <Input
                label="Join code"
                placeholder="6 characters, e.g. K7M2QX"
                value={v.joinCode}
                onChangeText={(t) => set('joinCode')(t.replace(/\s/g, '').toUpperCase())}
                error={errors.joinCode}
                maxLength={6}
                autoCapitalize="characters"
                autoCorrect={false}
                hint="Ask your team leader for the code."
              />
            ) : null}

            {withStartup ? (
              <>
                <Text style={styles.section}>Startup details</Text>
                <Input
                  label="Company name"
                  placeholder="As registered, e.g. Acme Labs Private Limited"
                  value={v.companyName}
                  onChangeText={set('companyName')}
                  error={errors.companyName}
                  maxLength={200}
                />
                <Input
                  label="Startup name"
                  value={v.startupName}
                  onChangeText={set('startupName')}
                  error={errors.startupName}
                  maxLength={200}
                />
                <Input
                  label="CIN"
                  placeholder="21 characters, e.g. U72900RJ2024PTC012345"
                  value={v.cin}
                  onChangeText={(t) => set('cin')(t.replace(/\s/g, '').toUpperCase())}
                  error={errors.cin}
                  maxLength={21}
                  autoCapitalize="characters"
                  autoCorrect={false}
                />
                <Checkbox
                  checked={v.privateLimited}
                  onChange={set('privateLimited')}
                  label="My company is a Private Limited company and is not registered under Section 8."
                  error={errors.privateLimited}
                />
              </>
            ) : null}

            {formError ? (
              <Text style={styles.formError} accessibilityLiveRegion="polite">
                {formError}
              </Text>
            ) : null}

            <TactileButton label={submitLabel} onPress={submit} loading={busy} disabled={busy} fullWidth size="lg" />
            <Pressable
              onPress={onClose}
              disabled={busy}
              accessibilityRole="button"
              accessibilityState={{ disabled: busy }}
              style={styles.cancel}
            >
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
          </KeyboardScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: colors.overlay },
  sheetWrap: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    maxHeight: '90%',
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
  },
  scroll: { flexShrink: 1 },
  body: { padding: screenPadding, gap: spacing['3'] },
  handle: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.accent,
    opacity: 0.3,
    marginBottom: spacing['2'],
  },
  title: { fontFamily: fontFamily.display, fontSize: 30, lineHeight: 30, color: colors.text },
  subtitle: { fontFamily: fontFamily.body, fontSize: 14, lineHeight: 20, color: colors.textSecondary, marginTop: -spacing['1'] },
  section: { fontFamily: fontFamily.bodySemiBold, fontSize: 14, color: colors.text, marginTop: spacing['2'] },
  cancel: { minHeight: minTouchTarget, alignItems: 'center', justifyContent: 'center' },
  cancelText: { fontFamily: fontFamily.bodySemiBold, fontSize: 15, color: colors.accentText },
  formError: { fontFamily: fontFamily.bodyMedium, fontSize: 14, color: colors.danger, textAlign: 'center' },
});
