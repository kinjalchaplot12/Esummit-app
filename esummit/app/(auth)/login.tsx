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
 *
 * Look (ui-redesign-v2-spec.md §5 "Login"): stage hero with the logo, big title, Google first,
 * "or use your email", floating-label inputs, tactile main button, mode switch link at the bottom.
 */

import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { ArrowLeft, Check, Circle, CircleAlert, Eye, EyeOff, MailCheck } from 'lucide-react-native';
import {
  IconButton,
  Input,
  Jaali,
  KeyboardScrollView,
  SlideSwitch,
  LogoBox,
  PressableScale,
  Spotlight,
  TactileButton,
} from '../../src/components';
import ENV from '../../src/config/env';
import { appleAvailable, appleTurnedOff } from '../../src/features/auth/appleSignIn';
import { useAuthActions } from '../../src/features/auth/useAuthActions';
import { AppApiError, errorMessage, fieldErrors } from '../../src/lib/errors';
import { PASSWORD_RULES, isStrongPassword, type User as AppUser } from '../../src/lib/schemas';
import { colors, fontFamily, googleColors, iconStroke, minTouchTarget, radius, spacing, ticket, typography, useScreen } from '../../src/theme';

type Mode = 'login' | 'signup' | 'forgot';
type Field = 'name' | 'email' | 'password' | 'confirmPassword' | 'referralCode';
type Errors = Partial<Record<Field, string>>;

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
  const [busy, setBusy] = useState<'form' | 'google' | 'apple' | 'resend' | null>(null);
  const [showApple, setShowApple] = useState(false);
  useEffect(() => {
    let alive = true;
    void appleAvailable().then((ok) => {
      if (alive) setShowApple(ok);
    });
    return () => {
      alive = false;
    };
  }, []);
  const auth = useAuthActions();
  const isSignup = mode === 'signup';
  const insets = useSafeAreaInsets();
  // Short phones: a lower header so the form starts higher up.
  const { short } = useScreen();
  const heroHeight = short ? HERO_HEIGHT_SHORT : HERO_HEIGHT;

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

  const signIn = async (kind: 'form' | 'google' | 'apple', action: () => Promise<AppUser>) => {
    setFormError(null);
    setNotVerified(false);
    setBusy(kind);
    try {
      const user = await action();
      router.replace(nextRoute(user, params.next));
    } catch (err) {
      if (!(err instanceof AppApiError && err.code === 'CANCELLED')) showError(err);
      if (kind === 'apple' && appleTurnedOff()) setShowApple(false);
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

  // No guest mode: from the plain login / sign-up form there is nowhere to go back to.
  const canGoBack = mode === 'forgot' || !!sent;
  const goBack = () => switchMode('login');

  const title = sent
    ? sent.title
    : mode === 'forgot'
      ? 'Reset password'
      : isSignup
        ? 'Create your account'
        : 'Welcome back';
  const subtitle = sent
    ? null
    : mode === 'forgot'
      ? "Enter your email and we'll send you a link to set a new password."
      : isSignup
        ? 'One account for the app and the E-Summit website.'
        : 'Log in with the account you use on the E-Summit website.';

  const eye = (
    <Pressable
      onPress={() => setShowPassword((s) => !s)}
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
    <KeyboardScrollView style={styles.screen} contentContainerStyle={{ paddingBottom: insets.bottom + spacing['6'] }}>
        {/* ── Hero: stage, spotlight, jaali, logo (runs under the status bar) ── */}
        <View style={[styles.hero, { height: heroHeight + insets.top, paddingTop: insets.top }]}>
          <Spotlight />
          <Jaali opacity={0.08} fade />
          {canGoBack ? (
            <IconButton
              icon={ArrowLeft}
              variant="glass"
              onPress={goBack}
              accessibilityLabel="Go back"
              style={[styles.back, { top: insets.top + spacing['2'] }]}
            />
          ) : null}
          <LogoBox size={LOGO_HEIGHT} />
        </View>

        {/* Switching log in / sign up / reset / sent slides the form across. */}
        <SlideSwitch
          switchKey={sent ? 'sent' : mode}
          index={sent ? 2 : mode === 'login' ? 0 : 1}
          style={styles.body}
        >
          <Text maxFontSizeMultiplier={1.3} style={styles.title} accessibilityRole="header">
            {title}
          </Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}

          {sent ? (
            <View style={styles.sent}>
              <MailCheck size={36} color={colors.accent} strokeWidth={iconStroke} />
              <Text style={styles.sentText} accessibilityLiveRegion="polite">
                {sent.message}
              </Text>
              <Text style={styles.sentHint}>Sent to {values.email.trim()}. Check your spam folder too.</Text>
              <TactileButton label="Back to log in" onPress={() => switchMode('login')} fullWidth size="lg" />
              {isSignup ? (
                <TextLink
                  label="Resend the link"
                  onPress={resend}
                  loading={busy === 'resend'}
                  disabled={busy !== null}
                />
              ) : null}
            </View>
          ) : (
            <>
              {mode !== 'forgot' ? (
                <>
                  <GoogleButton
                    onPress={() => signIn('google', auth.loginWithGoogle)}
                    loading={busy === 'google'}
                    disabled={busy !== null}
                  />
                  {showApple ? (
                    <AppleButton
                      signup={isSignup}
                      onPress={() => signIn('apple', auth.loginWithApple)}
                      disabled={busy !== null}
                    />
                  ) : null}
                  <View style={styles.dividerRow}>
                    <View style={styles.dividerLine} />
                    <Text style={styles.dividerLabel}>or use your email</Text>
                    <View style={styles.dividerLine} />
                  </View>
                </>
              ) : (
                <View style={styles.forgotSpacer} />
              )}

              <View style={styles.form}>
                {isSignup ? (
                  <Input
                    label="Full name"
                    placeholder="As on your college ID"
                    value={values.name}
                    onChangeText={set('name')}
                    error={errors.name}
                    autoCapitalize="words"
                    autoComplete="name"
                    textContentType="name"
                    maxLength={100}
                  />
                ) : null}
                <Input
                  label="Email"
                  placeholder="you@college.edu"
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
                />
                {mode !== 'forgot' ? (
                  <Input
                    label="Password"
                    placeholder={isSignup ? 'At least 8 characters' : 'Your password'}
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
                    rightIcon={eye}
                  />
                ) : null}

                {mode === 'login' ? (
                  <Pressable
                    onPress={() => switchMode('forgot')}
                    style={styles.forgot}
                    accessibilityRole="link"
                  >
                    <Text style={styles.link}>Forgot password?</Text>
                  </Pressable>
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
                          <View key={r.label} style={styles.rule} accessible accessibilityLabel={`${r.label}${met ? ', done' : ''}`}>
                            {met ? (
                              <Check size={16} color={colors.success} strokeWidth={iconStroke} />
                            ) : (
                              <Circle size={16} color={colors.textTertiary} strokeWidth={iconStroke} />
                            )}
                            <Text style={[styles.ruleText, met && styles.ruleMet]}>{r.label}</Text>
                          </View>
                        );
                      })}
                    </View>
                    <Input
                      label="Confirm password"
                      value={values.confirmPassword}
                      onChangeText={set('confirmPassword')}
                      error={errors.confirmPassword}
                      secureTextEntry={!showPassword}
                      autoCapitalize="none"
                      autoComplete="new-password"
                      textContentType="newPassword"
                      maxLength={100}
                    />
                    <Input
                      label="Referral code (optional)"
                      value={values.referralCode}
                      onChangeText={(t) => set('referralCode')(t.toUpperCase())}
                      error={errors.referralCode}
                      autoCapitalize="characters"
                      autoCorrect={false}
                      maxLength={20}
                      returnKeyType="go"
                      onSubmitEditing={submit}
                    />
                  </>
                ) : null}
              </View>

              {formError || notVerified ? (
                <View style={styles.notice} accessibilityLiveRegion="polite">
                  <CircleAlert size={20} color={colors.danger} strokeWidth={iconStroke} />
                  <View style={styles.noticeBody}>
                    {formError ? <Text style={styles.noticeText}>{formError}</Text> : null}
                    {notVerified ? (
                      <TextLink
                        label="Resend verification link"
                        onPress={resend}
                        loading={busy === 'resend'}
                        disabled={busy !== null}
                        align="left"
                      />
                    ) : null}
                  </View>
                </View>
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

              <TactileButton
                label={mode === 'forgot' ? 'Send reset link' : isSignup ? 'Create account' : 'Log in'}
                onPress={submit}
                loading={busy === 'form'}
                disabled={busy !== null}
                fullWidth
                size="lg"
              />

              <Pressable
                onPress={() => switchMode(mode === 'login' ? 'signup' : 'login')}
                accessibilityRole="link"
                style={styles.switch}
              >
                <Text style={styles.switchText}>
                  {mode === 'login' ? 'New here? ' : mode === 'signup' ? 'Already have an account? ' : 'Remembered it? '}
                  <Text style={styles.link}>{mode === 'login' ? 'Create an account' : 'Log in'}</Text>
                </Text>
              </Pressable>

              <Pressable onPress={() => router.push('/contact')} accessibilityRole="link" style={styles.switch}>
                <Text style={styles.switchText}>
                  Need help? <Text style={styles.link}>Contact us</Text>
                </Text>
              </Pressable>
            </>
          )}
        </SlideSwitch>
    </KeyboardScrollView>
  );
}

/**
 * Apple's official button (Apple reviews this), same width as the Google button, white on
 * the dark screen. iPhone only (appleSignIn.ts).
 */
function AppleButton({ signup, onPress, disabled }: { signup: boolean; onPress: () => void; disabled: boolean }) {
  const Apple = require('expo-apple-authentication') as typeof import('expo-apple-authentication');
  return (
    <View pointerEvents={disabled ? 'none' : 'auto'} style={[styles.appleWrap, disabled && styles.appleDim]}>
      <Apple.AppleAuthenticationButton
        buttonType={signup ? Apple.AppleAuthenticationButtonType.SIGN_UP : Apple.AppleAuthenticationButtonType.SIGN_IN}
        buttonStyle={Apple.AppleAuthenticationButtonStyle.WHITE}
        cornerRadius={26}
        style={styles.appleButton}
        onPress={onPress}
      />
    </View>
  );
}

/** Full-width white pill: Google "G" + "Continue with Google". */
function GoogleButton({ onPress, loading, disabled }: { onPress: () => void; loading: boolean; disabled: boolean }) {
  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel="Continue with Google"
      accessibilityState={{ disabled, busy: loading }}
      style={[styles.google, disabled && !loading && styles.dim]}
    >
      {loading ? (
        <ActivityIndicator color={ticket.ink} />
      ) : (
        <>
          <GoogleG />
          <Text style={styles.googleLabel}>Continue with Google</Text>
        </>
      )}
    </PressableScale>
  );
}

/** Lilac text button (resend links). */
function TextLink({
  label,
  onPress,
  loading,
  disabled,
  align = 'center',
}: {
  label: string;
  onPress: () => void;
  loading: boolean;
  disabled: boolean;
  align?: 'center' | 'left';
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled, busy: loading }}
      style={[styles.textLink, align === 'left' && styles.textLinkLeft]}
    >
      {loading ? <ActivityIndicator color={colors.accentText} /> : <Text style={styles.link}>{label}</Text>}
    </Pressable>
  );
}

/** Standard multicolour Google "G" mark. */
function GoogleG() {
  return (
    <Svg width={20} height={20} viewBox="0 0 48 48">
      <Path fill={googleColors.red} d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <Path fill={googleColors.blue} d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <Path fill={googleColors.yellow} d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <Path fill={googleColors.green} d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </Svg>
  );
}

const HERO_HEIGHT = 260 - 44; // 260 including a typical status bar
const HERO_HEIGHT_SHORT = 150;
const LOGO_HEIGHT = Math.round(190 / (1200 / 351)); // about 190 wide

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  hero: {
    backgroundColor: colors.stage,
    borderBottomLeftRadius: radius.stage,
    borderBottomRightRadius: radius.stage,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  back: { position: 'absolute', left: spacing['5'] },
  dim: { opacity: 0.6 },

  body: { paddingHorizontal: 24, paddingTop: spacing['6'] },
  title: { ...typography.screenTitle, fontSize: 40, lineHeight: 40, color: colors.text },
  subtitle: { fontFamily: fontFamily.body, fontSize: 15, lineHeight: 22, color: colors.textSecondary, marginTop: spacing['2'] },

  google: {
    marginTop: spacing['6'],
    height: 52,
    borderRadius: radius.pill,
    backgroundColor: ticket.stub,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing['3'],
  },
  googleLabel: { fontFamily: fontFamily.bodyBold, fontSize: 15, color: ticket.ink },
  appleWrap: { marginTop: spacing['3'] },
  appleDim: { opacity: 0.5 },
  appleButton: { width: '100%', height: 52 },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing['3'], marginVertical: spacing['5'] },
  dividerLine: { flex: 1, height: 1, backgroundColor: colors.divider },
  dividerLabel: { fontFamily: fontFamily.bodyMedium, fontSize: 13, color: colors.textTertiary },
  forgotSpacer: { height: spacing['6'] },

  form: { gap: spacing['3'], marginBottom: spacing['5'] },
  forgot: { alignSelf: 'flex-end', minHeight: minTouchTarget, justifyContent: 'center', marginTop: -spacing['2'], marginBottom: -spacing['3'] },
  link: { fontFamily: fontFamily.bodySemiBold, fontSize: 15, color: colors.accentText },
  rules: { gap: 6, paddingHorizontal: 2 },
  rule: { flexDirection: 'row', alignItems: 'center', gap: spacing['2'] },
  ruleText: { fontFamily: fontFamily.bodyMedium, fontSize: 13, color: colors.textSecondary },
  ruleMet: { color: colors.success },

  notice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing['3'],
    backgroundColor: colors.surface,
    borderRadius: radius.tile,
    padding: spacing['4'],
    marginBottom: spacing['5'],
  },
  noticeBody: { flex: 1 },
  noticeText: { fontFamily: fontFamily.bodyMedium, fontSize: 14, lineHeight: 20, color: colors.text },
  textLink: { minHeight: minTouchTarget, alignItems: 'center', justifyContent: 'center' },
  textLinkLeft: { alignItems: 'flex-start' },

  legal: {
    fontFamily: fontFamily.body,
    fontSize: 12.5,
    lineHeight: 18,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing['4'],
  },
  legalLink: { fontFamily: fontFamily.bodySemiBold, color: colors.accentText, textDecorationLine: 'underline' },

  switch: { minHeight: minTouchTarget, alignItems: 'center', justifyContent: 'center', marginTop: spacing['5'] },
  switchText: { fontFamily: fontFamily.bodyMedium, fontSize: 15, color: colors.textSecondary },

  sent: { marginTop: spacing['8'], gap: spacing['4'], alignItems: 'center' },
  sentText: { fontFamily: fontFamily.body, fontSize: 15, lineHeight: 23, color: colors.text, textAlign: 'center' },
  sentHint: { fontFamily: fontFamily.body, fontSize: 13.5, color: colors.textSecondary, textAlign: 'center' },
});
