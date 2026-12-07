/**
 * Login / Sign up — /login (sign-up mode: /login?mode=signup; return path: ?next=/event/slug)
 *
 * Same accounts as the E-Summit website (mobile-api-v1.md §2):
 * - Login:   email + password → POST /auth/login. EMAIL_NOT_VERIFIED offers "Resend link".
 * - Sign up: name, email, password (+ confirm), optional referral code → POST /auth/register.
 *            No sign-in yet: the user opens the link in their email, then logs in.
 * - Forgot password: email → POST /auth/forgot-password; the reset happens on the website.
 * - Google:  native sign-in → POST /auth/google.
 * After signing in: profile not completed → /complete-profile, else back to `next` or Home.
 * Server messages are shown as they are; VALIDATION_ERROR messages sit under their fields.
 */

import React, { useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import { ArrowLeft, Check, Eye, EyeOff, Gift, Lock, Mail, MailCheck, User } from 'lucide-react-native';
import { Button, IconButton, Input, Screen, SegmentedTabs, type SegmentOption } from '../../src/components';
import ENV from '../../src/config/env';
import { useAuthActions } from '../../src/features/auth/useAuthActions';
import { AppApiError, errorMessage, fieldErrors } from '../../src/lib/errors';
import { PASSWORD_RULES, isStrongPassword, type User as AppUser } from '../../src/lib/schemas';
import { colors, googleColors, fontFamily, fontSize, minTouchTarget, spacing } from '../../src/theme';

type Mode = 'login' | 'signup' | 'forgot';
type Field = 'name' | 'email' | 'password' | 'confirmPassword' | 'referralCode';
type Errors = Partial<Record<Field, string>>;

const MODES: SegmentOption<'login' | 'signup'>[] = [
  { value: 'login', label: 'Login' },
  { value: 'signup', label: 'Sign up' },
];

const EMAIL_RE = /^\S+@\S+\.\S+$/;

function validate(mode: Mode, v: Record<Field, string>): Errors {
  const e: Errors = {};
  if (!EMAIL_RE.test(v.email.trim())) e.email = 'Enter a valid email address';
  if (mode === 'forgot') return e;
  if (mode === 'signup') {
    if (v.name.trim().length < 2) e.name = 'Enter your full name';
    if (!isStrongPassword(v.password)) e.password = 'Your password needs all the points below';
    if (v.confirmPassword !== v.password) e.confirmPassword = 'Passwords do not match';
  } else if (!v.password) {
    e.password = 'Enter your password';
  }
  return e;
}

/** Where a signed-in user goes next. */
function nextRoute(user: AppUser, next?: string): Href {
  if (!user.onboardingCompleted) return { pathname: '/complete-profile', params: next ? { next } : {} };
  return (next && next.startsWith('/') ? next : '/(tabs)') as Href;
}

export default function LoginScreen(): React.JSX.Element {
  const params = useLocalSearchParams<{ mode?: string; next?: string }>();
  const [mode, setMode] = useState<Mode>(params.mode === 'signup' ? 'signup' : 'login');
  const [values, setValues] = useState<Record<Field, string>>({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    referralCode: '',
  });
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [notVerified, setNotVerified] = useState(false);
  /** Set after sign-up / reset / resend: shows the "check your email" panel. */
  const [sent, setSent] = useState<{ title: string; message: string } | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState<'form' | 'google' | 'resend' | null>(null);
  const auth = useAuthActions();
  const isSignup = mode === 'signup';

  const set = (field: Field) => (text: string) => {
    setValues((v) => ({ ...v, [field]: text }));
    if (errors[field]) setErrors((e) => ({ ...e, [field]: undefined }));
  };

  const switchMode = (m: Mode) => {
    setMode(m);
    setErrors({});
    setFormError(null);
    setNotVerified(false);
    setSent(null);
  };

  const showError = (err: unknown) => {
    const byField = fieldErrors(err) as Errors;
    setErrors(byField);
    setNotVerified(err instanceof AppApiError && err.code === 'EMAIL_NOT_VERIFIED');
    if (!Object.keys(byField).length) setFormError(errorMessage(err));
  };

  const signIn = async (kind: 'form' | 'google', action: () => Promise<AppUser>) => {
    setFormError(null);
    setNotVerified(false);
    setBusy(kind);
    try {
      const user = await action();
      router.replace(nextRoute(user, params.next));
    } catch (err) {
      if (!(err instanceof AppApiError && err.code === 'CANCELLED')) showError(err);
      setBusy(null);
    }
  };

  const resend = async () => {
    setBusy('resend');
    try {
      const { message } = await auth.resendVerification(values.email);
      setSent({ title: 'Check your email', message });
      setNotVerified(false);
      setFormError(null);
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  const submit = async () => {
    const e = validate(mode, values);
    setErrors(e);
    setFormError(null);
    if (Object.keys(e).length) return;
    const email = values.email.trim();

    if (mode === 'login') {
      await signIn('form', () => auth.login({ email, password: values.password }));
      return;
    }

    setBusy('form');
    try {
      if (mode === 'signup') {
        const res = await auth.register({
          name: values.name,
          email,
          password: values.password,
          confirmPassword: values.confirmPassword,
          referralCode: values.referralCode,
        });
        setSent({ title: 'Verify your email', message: res.message });
      } else {
        const { message } = await auth.forgotPassword(email);
        setSent({ title: 'Check your email', message });
      }
    } catch (err) {
      showError(err);
    } finally {
      setBusy(null);
    }
  };

  // Fresh from the intro there is no history: "back" lets them browse as a guest.
  const goBack = () => {
    if (mode === 'forgot' || sent) return switchMode('login');
    return router.canGoBack() ? router.back() : router.replace('/(tabs)');
  };

  const title = sent
    ? sent.title
    : mode === 'forgot'
      ? 'Reset password'
      : isSignup
        ? 'Create account'
        : 'Welcome back';
  const subtitle = sent
    ? null
    : mode === 'forgot'
      ? "Enter your email and we'll send you a link to set a new password."
      : isSignup
        ? 'One account for the app and the E-Summit website.'
        : 'Log in with your E-Summit website account.';

  return (
    <Screen scroll keyboardAware contentStyle={styles.content}>
      {/* Decorative circles, top-right (behind the content) */}
      <View pointerEvents="none" style={styles.decor} importantForAccessibility="no-hide-descendants">
        <View style={styles.decorBig} />
        <View style={styles.decorSmall} />
      </View>

      <View style={styles.topRow}>
        <IconButton icon={ArrowLeft} onPress={goBack} accessibilityLabel="Go back" />
      </View>

      <Text style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}

      {sent ? (
        <View style={styles.sent}>
          <MailCheck size={40} color={colors.accent} strokeWidth={1.75} />
          <Text style={styles.sentText} accessibilityLiveRegion="polite">
            {sent.message}
          </Text>
          <Text style={styles.sentHint}>Sent to {values.email.trim()}. Check your spam folder too.</Text>
          <Button label="Back to login" onPress={() => switchMode('login')} fullWidth size="lg" />
          {isSignup ? (
            <Button
              label="Resend the link"
              variant="text"
              onPress={resend}
              loading={busy === 'resend'}
              disabled={busy !== null}
              fullWidth
            />
          ) : null}
        </View>
      ) : (
        <>
          {mode !== 'forgot' ? (
            <SegmentedTabs options={MODES} value={mode} onChange={switchMode} style={styles.toggle} />
          ) : (
            <View style={styles.toggleSpacer} />
          )}

          <View style={styles.form}>
            {isSignup ? (
              <Input
                placeholder="Full name"
                value={values.name}
                onChangeText={set('name')}
                error={errors.name}
                autoCapitalize="words"
                autoComplete="name"
                textContentType="name"
                maxLength={100}
                leftIcon={<User size={18} color={colors.textMuted} />}
              />
            ) : null}
            <Input
              placeholder="Email"
              value={values.email}
              onChangeText={set('email')}
              error={errors.email}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType={mode === 'forgot' ? 'send' : 'next'}
              onSubmitEditing={mode === 'forgot' ? submit : undefined}
              leftIcon={<Mail size={18} color={colors.textMuted} />}
            />
            {mode !== 'forgot' ? (
              <Input
                placeholder="Password"
                value={values.password}
                onChangeText={set('password')}
                error={errors.password}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoComplete={isSignup ? 'new-password' : 'current-password'}
                textContentType={isSignup ? 'newPassword' : 'password'}
                returnKeyType={isSignup ? 'next' : 'go'}
                onSubmitEditing={isSignup ? undefined : submit}
                maxLength={100}
                leftIcon={<Lock size={18} color={colors.textMuted} />}
                rightIcon={
                  <Pressable
                    onPress={() => setShowPassword((s) => !s)}
                    hitSlop={12}
                    accessibilityRole="button"
                    accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? (
                      <EyeOff size={18} color={colors.textMuted} />
                    ) : (
                      <Eye size={18} color={colors.textMuted} />
                    )}
                  </Pressable>
                }
              />
            ) : null}

            {isSignup ? (
              <>
                <View style={styles.rules} accessibilityLabel="Password rules">
                  {[
                    ...PASSWORD_RULES,
                    {
                      label: 'Passwords match',
                      test: (pw: string) => pw.length > 0 && pw === values.confirmPassword,
                    },
                  ].map((r) => {
                    const met = r.test(values.password);
                    return (
                      <View key={r.label} style={styles.rule}>
                        <Check size={14} color={met ? colors.success : colors.textMuted} strokeWidth={met ? 3 : 2} />
                        <Text style={[styles.ruleText, met && styles.ruleMet]}>{r.label}</Text>
                      </View>
                    );
                  })}
                </View>
                <Input
                  placeholder="Confirm password"
                  value={values.confirmPassword}
                  onChangeText={set('confirmPassword')}
                  error={errors.confirmPassword}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoComplete="new-password"
                  textContentType="newPassword"
                  maxLength={100}
                  leftIcon={<Lock size={18} color={colors.textMuted} />}
                />
                <Input
                  placeholder="Referral code (optional)"
                  value={values.referralCode}
                  onChangeText={(t) => set('referralCode')(t.toUpperCase())}
                  error={errors.referralCode}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  maxLength={20}
                  returnKeyType="go"
                  onSubmitEditing={submit}
                  leftIcon={<Gift size={18} color={colors.textMuted} />}
                />
              </>
            ) : null}

            {mode === 'login' ? (
              <Pressable
                onPress={() => switchMode('forgot')}
                style={styles.forgot}
                hitSlop={8}
                accessibilityRole="link"
              >
                <Text style={styles.forgotLabel}>Forgot password?</Text>
              </Pressable>
            ) : null}
          </View>

          {formError ? (
            <Text style={styles.formError} accessibilityLiveRegion="polite">
              {formError}
            </Text>
          ) : null}
          {notVerified ? (
            <Button
              label="Resend verification link"
              variant="outline"
              onPress={resend}
              loading={busy === 'resend'}
              disabled={busy !== null}
              fullWidth
              style={styles.resend}
            />
          ) : null}

          {isSignup ? (
            <Text style={styles.legal}>
              By signing up you agree to our{' '}
              <Text
                style={styles.legalLink}
                accessibilityRole="link"
                onPress={() => Linking.openURL(ENV.PRIVACY_URL).catch(() => undefined)}
              >
                privacy notice
              </Text>
              .
            </Text>
          ) : null}

          <Button
            label={mode === 'forgot' ? 'Send reset link' : isSignup ? 'Create account' : 'Login'}
            onPress={submit}
            loading={busy === 'form'}
            disabled={busy !== null}
            fullWidth
            size="lg"
          />

          {mode !== 'forgot' ? (
            <>
              <View style={styles.dividerRow}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerLabel}>or</Text>
                <View style={styles.dividerLine} />
              </View>

              <Button
                variant="white"
                label="Continue with Google"
                leftIcon={<GoogleG />}
                onPress={() => signIn('google', auth.loginWithGoogle)}
                loading={busy === 'google'}
                disabled={busy !== null}
                fullWidth
                size="lg"
              />
            </>
          ) : null}
        </>
      )}
    </Screen>
  );
}

/** Standard multicolour Google "G" mark. */
function GoogleG() {
  return (
    <Svg width={18} height={18} viewBox="0 0 48 48">
      <Path fill={googleColors.red} d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <Path fill={googleColors.blue} d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <Path fill={googleColors.yellow} d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <Path fill={googleColors.green} d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </Svg>
  );
}

const DECOR_BIG = 220;
const DECOR_SMALL = 28;

const styles = StyleSheet.create({
  content: { paddingTop: spacing['2'] },
  decor: { position: 'absolute', top: 0, right: 0 },
  decorBig: {
    position: 'absolute',
    top: -DECOR_BIG * 0.45,
    right: -DECOR_BIG * 0.4,
    width: DECOR_BIG,
    height: DECOR_BIG,
    borderRadius: DECOR_BIG / 2,
    backgroundColor: colors.primary,
  },
  decorSmall: {
    position: 'absolute',
    top: DECOR_BIG * 0.5,
    right: DECOR_BIG * 0.55,
    width: DECOR_SMALL,
    height: DECOR_SMALL,
    borderRadius: DECOR_SMALL / 2,
    backgroundColor: colors.accent,
  },
  topRow: { height: minTouchTarget, justifyContent: 'center', marginBottom: spacing['4'] },
  title: { fontFamily: fontFamily.heading, fontSize: fontSize['4xl'], color: colors.text },
  subtitle: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.base,
    color: colors.textMuted,
    marginTop: spacing['2'],
    lineHeight: fontSize.base * 1.5,
  },
  toggle: { marginTop: spacing['8'], marginBottom: spacing['6'] },
  toggleSpacer: { height: spacing['8'] },
  form: { gap: spacing['3'], marginBottom: spacing['6'] },
  rules: { gap: spacing['1'], paddingHorizontal: spacing['1'] },
  rule: { flexDirection: 'row', alignItems: 'center', gap: spacing['2'] },
  ruleText: { fontFamily: fontFamily.body, fontSize: fontSize.xs, color: colors.textMuted },
  ruleMet: { color: colors.success },
  forgot: { alignSelf: 'flex-end', paddingVertical: spacing['1'] },
  forgotLabel: { fontFamily: fontFamily.bodyMedium, fontSize: fontSize.sm, color: colors.accent },
  formError: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.sm,
    color: colors.danger,
    textAlign: 'center',
    marginBottom: spacing['4'],
  },
  resend: { marginBottom: spacing['4'] },
  legal: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    textAlign: 'center',
    marginBottom: spacing['4'],
  },
  legalLink: { fontFamily: fontFamily.bodySemiBold, color: colors.accent, textDecorationLine: 'underline' },
  sent: { marginTop: spacing['8'], gap: spacing['4'], alignItems: 'center' },
  sentText: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.base,
    lineHeight: fontSize.base * 1.5,
    color: colors.text,
    textAlign: 'center',
  },
  sentHint: { fontFamily: fontFamily.body, fontSize: fontSize.sm, color: colors.textMuted, textAlign: 'center' },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing['3'],
    marginVertical: spacing['6'],
  },
  dividerLine: { flex: 1, height: 1, backgroundColor: colors.cardBorder },
  dividerLabel: { fontFamily: fontFamily.body, fontSize: fontSize.sm, color: colors.textMuted },
});
