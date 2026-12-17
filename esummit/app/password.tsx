/**
 * Password — /password (mobile-app-guide.md §3.6, mobile-api-v1.md §2.11). Profile → Password.
 *   hasPassword false (Google / Apple account): "Set a password": New + Confirm, with the note
 *     "Set a password to also log in with your email, in the app and on the website."
 *   hasPassword true: "Change password": Current + New + Confirm.
 *   Live rules under the new password, as on sign-up; every field has a show / hide eye.
 *   POST /users/me/password. Success: the server's message, and the profile is reloaded
 *   (hasPassword becomes true). This phone stays signed in; other devices and the website
 *   are signed out. WRONG_PASSWORD shows under the current password.
 */

import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CircleCheck } from 'lucide-react-native';
import { api } from '../src/api/client';
import { BackTitle, Input, KeyboardScrollView, TactileButton } from '../src/components';
import { PasswordEye, PasswordRules } from '../src/features/account/PasswordBits';
import { AppApiError, errorMessage, fieldErrors } from '../src/lib/errors';
import { isStrongPassword } from '../src/lib/schemas';
import { selectUser, useAuthStore } from '../src/store/authStore';
import { colors, fontFamily, iconStroke, radius, screenPadding, spacing } from '../src/theme';

export default function PasswordScreen(): React.JSX.Element {
  const user = useAuthStore(selectUser);
  const refreshUser = useAuthStore((s) => s.refreshUser);
  const hasPassword = user?.hasPassword !== false;

  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [shown, setShown] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const ready = (!hasPassword || current.length > 0) && isStrongPassword(next) && next === confirm;
  const eye = <PasswordEye shown={shown} onToggle={() => setShown((v) => !v)} />;

  const submit = async () => {
    if (!ready || busy) return;
    setBusy(true);
    setErrors({});
    setError(null);
    try {
      const res = await api.setPassword({
        ...(hasPassword ? { currentPassword: current } : {}),
        newPassword: next,
        confirmPassword: confirm,
      });
      setDone(res.message);
      setCurrent('');
      setNext('');
      setConfirm('');
      await refreshUser().catch(() => undefined);
    } catch (err) {
      if (err instanceof AppApiError && err.code === 'WRONG_PASSWORD') {
        setErrors({ currentPassword: 'Your current password is incorrect.' });
      } else {
        const fields = fieldErrors(err);
        if (Object.keys(fields).length > 0) setErrors(fields);
        else setError(errorMessage(err, 'Could not save your password. Please try again.'));
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <KeyboardScrollView style={styles.flex} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <BackTitle title={hasPassword ? 'Change password' : 'Set a password'} size={40} />
        <View style={styles.body}>
          {done ? (
            <View style={styles.done} accessibilityLiveRegion="polite">
              <CircleCheck size={22} color={colors.success} strokeWidth={iconStroke} />
              <Text style={styles.doneText}>{done}</Text>
            </View>
          ) : null}
          <Text style={styles.note}>
            {hasPassword
              ? 'You stay signed in on this phone. Other devices and the website are signed out.'
              : 'Set a password to also log in with your email, in the app and on the website.'}
          </Text>
          {hasPassword ? (
            <Input
              label="Current password"
              value={current}
              onChangeText={(t) => {
                setCurrent(t);
                setErrors((e) => ({ ...e, currentPassword: '' }));
              }}
              error={errors.currentPassword || undefined}
              secureTextEntry={!shown}
              autoCapitalize="none"
              autoComplete="current-password"
              textContentType="password"
              maxLength={100}
              rightIcon={eye}
            />
          ) : null}
          <Input
            label="New password"
            value={next}
            onChangeText={setNext}
            error={errors.newPassword || undefined}
            secureTextEntry={!shown}
            autoCapitalize="none"
            autoComplete="new-password"
            textContentType="newPassword"
            maxLength={100}
            rightIcon={hasPassword ? undefined : eye}
          />
          <PasswordRules password={next} confirm={confirm} />
          <Input
            label="Confirm new password"
            value={confirm}
            onChangeText={setConfirm}
            error={errors.confirmPassword || undefined}
            secureTextEntry={!shown}
            autoCapitalize="none"
            autoComplete="new-password"
            textContentType="newPassword"
            maxLength={100}
          />
          {error ? (
            <Text style={styles.error} accessibilityLiveRegion="polite">
              {error}
            </Text>
          ) : null}
          <TactileButton
            label={hasPassword ? 'Change password' : 'Set password'}
            size="lg"
            fullWidth
            disabled={!ready}
            loading={busy}
            onPress={() => void submit()}
          />
        </View>
      </KeyboardScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  content: { flexGrow: 1, paddingBottom: spacing['10'], gap: spacing['5'] },
  body: { paddingHorizontal: screenPadding, gap: spacing['4'] },
  note: { fontFamily: fontFamily.body, fontSize: 15, lineHeight: 22, color: colors.textSecondary },
  done: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing['3'],
    padding: 14,
    borderRadius: radius.list,
    backgroundColor: colors.surface,
  },
  doneText: { flex: 1, fontFamily: fontFamily.bodyMedium, fontSize: 15, lineHeight: 21, color: colors.text },
  error: { fontFamily: fontFamily.body, fontSize: 14, lineHeight: 20, color: colors.danger },
});
