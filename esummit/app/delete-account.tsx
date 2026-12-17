/**
 * Delete account — /delete-account (mobile-app-guide.md §4.1, mobile-api-v1.md §4.4).
 * The same rules as the website's /account/delete page; required by both app stores.
 *
 *   Loads the preview (GET /users/me/delete, changes nothing).
 *   Can't delete (organiser, passes): the server's messages, no Delete button.
 *   Can delete: what will happen (deleteModel.ts, only from the preview), the password
 *     (only when needsPassword), a box to type DELETE, then "Delete my account"
 *     (POST /users/me/delete). WRONG_PASSWORD shows under the password; ACCOUNT_LOCKED
 *     and anything else show above the button. The password has a show / hide eye.
 *   Server error (5xx, or a reply that isn't the API's): the app asks GET /users/me whether
 *     the account still exists. Gone → treated as deleted. Still there → the error with its
 *     HTTP status, so the website team can find it in the server logs.
 *   Deleted: every session is gone on the server, so this phone is cleared without
 *     calling /auth/logout (tokens, cached data, entry QR, Google account), the server's
 *     message is shown and the app goes to sign-in.
 *
 * hasApple: on iPhone, Apple's sheet asks once more and its fresh authorization code is sent
 *   (Apple's rule, §4.4); cancelling stops the delete. Elsewhere deletion goes without it.
 */

import React, { useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CircleAlert, Eye, EyeOff, Trash2 } from 'lucide-react-native';
import { api } from '../src/api/client';
import { BackTitle, ErrorState, Input, KeyboardScrollView, Skeleton, TactileButton } from '../src/components';
import { canConfirmDelete, deleteConsequences } from '../src/features/account/deleteModel';
import { appleAuthorizationCode } from '../src/features/auth/appleSignIn';
import { AppApiError } from '../src/lib/errors';
import type { DeletePreview } from '../src/lib/schemas';
import { selectUser, useAuthStore } from '../src/store/authStore';
import { colors, fontFamily, iconStroke, radius, screenPadding, spacing } from '../src/theme';

export default function DeleteAccountScreen(): React.JSX.Element {
  const user = useAuthStore(selectUser);
  const preview = useQuery({
    queryKey: ['deletePreview', user?.id ?? 'guest'],
    queryFn: () => api.getDeletePreview(),
    enabled: !!user,
    staleTime: 0,
    gcTime: 0,
    retry: false,
  });

  let body: React.ReactNode;
  if (preview.isPending) {
    body = (
      <View style={styles.gap} accessibilityLabel="Loading" accessibilityState={{ busy: true }}>
        <Skeleton height={220} borderRadius={radius.list} />
        <Skeleton height={58} borderRadius={16} />
      </View>
    );
  } else if (preview.isError) {
    body = <ErrorState title="Could not load this" onRetry={() => void preview.refetch()} />;
  } else if (!preview.data.canDelete) {
    body = <Blocked preview={preview.data} />;
  } else {
    body = <DeleteForm preview={preview.data} onLocked={() => void preview.refetch()} />;
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <KeyboardScrollView style={styles.flex} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <BackTitle title="Delete account" size={40} />
        <View style={styles.body}>{body}</View>
      </KeyboardScrollView>
    </SafeAreaView>
  );
}

function Blocked({ preview }: { preview: DeletePreview }) {
  return (
    <View style={styles.card}>
      <CircleAlert size={28} color={colors.warning} strokeWidth={iconStroke} />
      <Text style={styles.cardTitle}>Your account can't be deleted here</Text>
      {preview.blockers.map((b) => (
        <Text key={b.code} style={styles.text}>
          {b.message}
        </Text>
      ))}
    </View>
  );
}

function DeleteForm({ preview, onLocked }: { preview: DeletePreview; onLocked: () => void }) {
  const forgetSession = useAuthStore((s) => s.forgetSession);
  const queryClient = useQueryClient();
  const [confirm, setConfirm] = useState('');
  const [password, setPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | undefined>();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const ready = canConfirmDelete(confirm, password, preview.needsPassword);

  const onDelete = async () => {
    if (!ready || busy) return;
    setBusy(true);
    setError(null);
    setPasswordError(undefined);
    try {
      // Apple-linked account on iPhone: confirm with Apple so the server can revoke the link.
      let appleCode: string | undefined;
      if (preview.hasApple && Platform.OS === 'ios') {
        try {
          appleCode = await appleAuthorizationCode();
        } catch (err) {
          if (err instanceof AppApiError && err.code === 'CANCELLED') {
            setBusy(false);
            return;
          }
          // Apple unavailable: deletion still works without the code.
        }
      }
      const res = await api.deleteAccount({
        confirm: 'DELETE',
        ...(preview.needsPassword ? { password } : {}),
        ...(appleCode ? { appleAuthorizationCode: appleCode } : {}),
      });
      await finish(res.message);
    } catch (err) {
      if (__DEV__ && err instanceof AppApiError) {
        console.warn('[delete account] failed', err.statusCode, err.code, err.message);
      }
      if (isServerFailure(err) && (await accountIsGone())) {
        // The server deleted the account but its reply failed (e.g. the email step).
        await finish('Your account has been deleted.');
        return;
      }
      if (err instanceof AppApiError && err.code === 'WRONG_PASSWORD') {
        setPasswordError(err.message || 'Wrong password.');
      } else if (err instanceof AppApiError && err.code === 'ACCOUNT_LOCKED') {
        setError(err.message);
        onLocked();
      } else if (isServerFailure(err)) {
        const status = err instanceof AppApiError && err.statusCode ? ` (error ${err.statusCode})` : '';
        setError(
          `The server couldn't delete your account${status}. Your account is still there. Please try again in a few minutes; if it keeps happening, contact the E-Summit team.`,
        );
      } else {
        setError(err instanceof AppApiError ? err.message : 'Could not delete your account. Please try again.');
      }
      setBusy(false);
    }
  };

  /** Every session is already gone on the server: clear this phone, don't call /auth/logout. */
  const finish = async (message: string) => {
    await forgetSession();
    queryClient.clear();
    router.replace('/(auth)/login');
    Alert.alert('Account deleted', message);
  };

  const eye = (
    <Pressable
      onPress={() => setShowPassword((v) => !v)}
      hitSlop={13}
      accessibilityRole="button"
      accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
    >
      {showPassword ? (
        <EyeOff size={20} color={colors.textSecondary} strokeWidth={iconStroke} />
      ) : (
        <Eye size={20} color={colors.textSecondary} strokeWidth={iconStroke} />
      )}
    </Pressable>
  );

  return (
    <View style={styles.gap}>
      <View style={styles.card}>
        <Trash2 size={26} color={colors.danger} strokeWidth={iconStroke} />
        <Text style={styles.cardTitle}>This can't be undone</Text>
        <Text style={styles.text}>Deleting your E-Summit account means:</Text>
        <View style={styles.lines}>
          {deleteConsequences(preview).map((line) => (
            <View key={line} style={styles.lineRow}>
              <View style={styles.dot} />
              <Text style={styles.lineText}>{line}</Text>
            </View>
          ))}
        </View>
        <Text style={styles.small}>You'll get a confirmation email.</Text>
        {preview.hasApple && Platform.OS === 'ios' ? (
          <Text style={styles.small}>Apple will ask you to confirm once more.</Text>
        ) : null}
      </View>

      {preview.needsPassword ? (
        <Input
          label="Your password"
          placeholder="Your password"
          value={password}
          onChangeText={(t) => {
            setPassword(t);
            setPasswordError(undefined);
          }}
          error={passwordError}
          secureTextEntry={!showPassword}
          autoCapitalize="none"
          autoComplete="current-password"
          textContentType="password"
          maxLength={100}
          rightIcon={eye}
        />
      ) : null}
      <Input
        label="Type DELETE to confirm"
        placeholder="DELETE"
        value={confirm}
        onChangeText={setConfirm}
        autoCapitalize="characters"
        autoCorrect={false}
      />

      {error ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}

      <TactileButton
        label="Delete my account"
        size="lg"
        fullWidth
        disabled={!ready}
        loading={busy}
        onPress={() => void onDelete()}
      />
    </View>
  );
}

/** A 5xx, or a reply without the API's error format: not something the user did wrong. */
function isServerFailure(err: unknown): boolean {
  if (!(err instanceof AppApiError)) return false;
  return err.statusCode >= 500 || err.code === 'UNKNOWN_ERROR' || err.code === 'SCHEMA_MISMATCH';
}

/** After a server failure: is the account already deleted? (Its sessions are gone, so /users/me is 401.) */
async function accountIsGone(): Promise<boolean> {
  try {
    await api.getMe();
    return false;
  } catch (e) {
    return e instanceof AppApiError && e.statusCode === 401;
  }
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  content: { flexGrow: 1, paddingBottom: spacing['10'], gap: spacing['5'] },
  body: { paddingHorizontal: screenPadding },
  gap: { gap: spacing['4'] },
  card: { backgroundColor: colors.surface, borderRadius: radius.list, padding: 18, gap: spacing['3'] },
  cardTitle: { fontFamily: fontFamily.bodySemiBold, fontSize: 18, lineHeight: 24, color: colors.text },
  text: { fontFamily: fontFamily.body, fontSize: 15, lineHeight: 22, color: colors.textSecondary },
  small: { fontFamily: fontFamily.body, fontSize: 13, lineHeight: 19, color: colors.textTertiary },
  lines: { gap: spacing['2'] },
  lineRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.danger, marginTop: 8 },
  lineText: { flex: 1, fontFamily: fontFamily.body, fontSize: 15, lineHeight: 22, color: colors.text },
  error: { fontFamily: fontFamily.body, fontSize: 14, lineHeight: 20, color: colors.danger },
});
