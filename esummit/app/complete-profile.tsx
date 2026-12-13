/**
 * Complete profile — /complete-profile (?next=/event/slug)  (mobile-api-v1.md §4.2–4.3)
 *
 * Needed once before registering for events. Also used to edit the profile later.
 * The form comes from GET /users/me/onboarding: profession options, the label for
 * the institute box ("School Name", "College / Institute Name"…), the guardian
 * consent text, and the saved answers. Saved with POST /users/me/onboarding.
 * A referral code can only be added once; after that it's shown, not editable.
 */

import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, LogOut } from 'lucide-react-native';
import { api } from '../src/api/client';
import { Button, Checkbox, Chip, ErrorState, IconButton, Input, Screen } from '../src/components';
import { errorMessage, fieldErrors } from '../src/lib/errors';
import { PHONE_RE, type OnboardingInput, type Profession } from '../src/lib/schemas';
import { useAuthStore } from '../src/store/authStore';
import { colors, fontFamily, fontSize, minTouchTarget, spacing } from '../src/theme';

type Field =
  | 'firstName'
  | 'lastName'
  | 'phoneNumber'
  | 'country'
  | 'pincode'
  | 'profession'
  | 'instituteName'
  | 'referralCode'
  | 'guardianConsent';
type Errors = Partial<Record<Field, string>>;

interface Values {
  firstName: string;
  lastName: string;
  phoneNumber: string;
  country: string;
  pincode: string;
  profession: Profession | null;
  instituteName: string;
  referralCode: string;
  guardianConsent: boolean;
}

function validate(v: Values): Errors {
  const e: Errors = {};
  if (!v.firstName.trim()) e.firstName = 'Enter your first name';
  if (!v.lastName.trim()) e.lastName = 'Enter your last name';
  if (!PHONE_RE.test(v.phoneNumber.trim())) e.phoneNumber = 'Use 7–20 digits (spaces, +, - and brackets are fine)';
  if (v.country.trim().length < 2) e.country = 'Enter your country';
  if (v.pincode.trim().length < 3) e.pincode = 'Enter your pincode';
  if (!v.profession) e.profession = 'Choose what describes you';
  if (v.instituteName.trim().length < 2) e.instituteName = 'Enter the name';
  if (v.profession === 'SCHOOL_STUDENT' && !v.guardianConsent)
    e.guardianConsent = 'Please confirm you have permission to register';
  return e;
}

export default function CompleteProfileScreen(): React.JSX.Element {
  const { next } = useLocalSearchParams<{ next?: string }>();
  const setUser = useAuthStore((s) => s.setUser);
  const logout = useAuthStore((s) => s.logout);
  const signedIn = useAuthStore((s) => s.user !== null);
  const queryClient = useQueryClient();

  const form = useQuery({
    queryKey: ['onboarding'],
    queryFn: () => api.getOnboarding(),
    enabled: signedIn,
    staleTime: 0,
  });

  const [v, setV] = useState<Values | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Fill the form once with the saved answers.
  useEffect(() => {
    if (!form.data || v) return;
    const p = form.data.profile;
    setV({
      firstName: p.firstName ?? '',
      lastName: p.lastName ?? '',
      phoneNumber: p.phoneNumber ?? '',
      country: p.country ?? 'India',
      pincode: p.pincode ?? '',
      profession: p.profession ?? null,
      instituteName: p.instituteName ?? '',
      referralCode: '',
      guardianConsent: false,
    });
  }, [form.data, v]);

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)'));
  /** First-time form: the app can't be used without it, so the way out is signing out. */
  const signOut = async () => {
    await logout();
    router.replace('/(auth)/login');
  };

  if (!signedIn) {
    return (
      <Screen contentStyle={styles.center}>
        <Text style={styles.title}>Log in first</Text>
        <Button label="Log in" onPress={() => router.replace('/(auth)/login')} />
      </Screen>
    );
  }

  if (form.isError) {
    return (
      <Screen contentStyle={styles.center}>
        <ErrorState
          title="Could not load the form"
          message={errorMessage(form.error, "Couldn't load. Check your connection.")}
          onRetry={() => void form.refetch()}
        />
      </Screen>
    );
  }

  if (!form.data || !v) {
    return (
      <Screen contentStyle={styles.center}>
        <ActivityIndicator color={colors.accent} size="large" />
      </Screen>
    );
  }

  const { professions, guardianConsentText } = form.data.form;
  const savedReferral = form.data.profile.referralCode ?? null;
  const editing = form.data.profile.onboardingCompleted;
  const chosen = professions.find((p) => p.value === v.profession);

  const set = <K extends keyof Values>(field: K) => (value: Values[K]) => {
    setV((s) => (s ? { ...s, [field]: value } : s));
    setErrors((e) => ({ ...e, [field]: undefined }));
  };

  const submit = async () => {
    const e = validate(v);
    setErrors(e);
    setFormError(null);
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      const body: OnboardingInput = {
        firstName: v.firstName.trim(),
        lastName: v.lastName.trim(),
        phoneNumber: v.phoneNumber.trim(),
        country: v.country.trim(),
        pincode: v.pincode.trim(),
        profession: v.profession!,
        instituteName: v.instituteName.trim(),
        ...(!savedReferral && v.referralCode.trim() ? { referralCode: v.referralCode.trim() } : {}),
        ...(v.profession === 'SCHOOL_STUDENT' ? { guardianConsent: true } : {}),
      };
      await api.saveOnboarding(body);
      setUser(await api.getMe());
      // Eligibility, track and personalised fields may all have changed.
      await queryClient.invalidateQueries();
      router.replace((next && next.startsWith('/') ? next : '/(tabs)') as Href);
    } catch (err) {
      const byField = fieldErrors(err) as Errors;
      setErrors(byField);
      if (!Object.keys(byField).length) setFormError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen scroll keyboardAware contentStyle={styles.content}>
      <View style={styles.topRow}>
        {editing ? (
          <IconButton icon={ArrowLeft} onPress={goBack} accessibilityLabel="Go back" />
        ) : (
          <IconButton icon={LogOut} onPress={() => void signOut()} accessibilityLabel="Sign out" />
        )}
      </View>

      <Text style={styles.title} accessibilityRole="header">
        {editing ? 'Edit profile' : 'Complete your profile'}
      </Text>
      <Text style={styles.subtitle}>
        {editing
          ? 'These details are shared with the E-Summit website.'
          : 'Needed once before you register for events.'}
      </Text>

      <View style={styles.form}>
        <View style={styles.row}>
          <Input
            label="First name"
            value={v.firstName}
            onChangeText={set('firstName')}
            error={errors.firstName}
            autoComplete="given-name"
            textContentType="givenName"
            maxLength={50}
            containerStyle={styles.flex}
          />
          <Input
            label="Last name"
            value={v.lastName}
            onChangeText={set('lastName')}
            error={errors.lastName}
            autoComplete="family-name"
            textContentType="familyName"
            maxLength={50}
            containerStyle={styles.flex}
          />
        </View>
        <Input
          label="Phone number"
          placeholder="+91 98765 43210"
          value={v.phoneNumber}
          onChangeText={set('phoneNumber')}
          error={errors.phoneNumber}
          keyboardType="phone-pad"
          autoComplete="tel"
          textContentType="telephoneNumber"
          maxLength={20}
        />
        <View style={styles.row}>
          <Input
            label="Country"
            value={v.country}
            onChangeText={set('country')}
            error={errors.country}
            autoComplete="country"
            maxLength={100}
            containerStyle={styles.flex}
          />
          <Input
            label="Pincode"
            value={v.pincode}
            onChangeText={set('pincode')}
            error={errors.pincode}
            keyboardType="number-pad"
            autoComplete="postal-code"
            textContentType="postalCode"
            maxLength={10}
            containerStyle={styles.flex}
          />
        </View>

        <View style={styles.group}>
          <Text style={styles.label}>I am a…</Text>
          <View style={styles.chips}>
            {professions.map((p) => (
              <Chip
                key={p.value}
                label={p.label}
                selected={v.profession === p.value}
                onPress={() => set('profession')(p.value)}
              />
            ))}
          </View>
          {errors.profession ? <Text style={styles.error}>{errors.profession}</Text> : null}
        </View>

        {chosen ? (
          <Input
            label={chosen.instituteLabel}
            value={v.instituteName}
            onChangeText={set('instituteName')}
            error={errors.instituteName}
            autoCapitalize="words"
            maxLength={200}
          />
        ) : null}

        {v.profession === 'SCHOOL_STUDENT' ? (
          <Checkbox
            checked={v.guardianConsent}
            onChange={set('guardianConsent')}
            label={guardianConsentText}
            error={errors.guardianConsent}
          />
        ) : null}

        {savedReferral ? (
          <Text style={styles.small}>Referral code: {savedReferral}</Text>
        ) : (
          <Input
            label="Referral code (optional)"
            value={v.referralCode}
            onChangeText={(t) => set('referralCode')(t.toUpperCase())}
            error={errors.referralCode}
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={20}
            hint="From a Campus Ambassador. It can only be added once."
          />
        )}
      </View>

      {formError ? (
        <Text style={styles.formError} accessibilityLiveRegion="polite">
          {formError}
        </Text>
      ) : null}

      <Button label={editing ? 'Save' : 'Continue'} onPress={submit} loading={busy} disabled={busy} fullWidth size="lg" />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: spacing['2'], paddingBottom: spacing['8'] },
  center: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: spacing['4'] },
  topRow: { height: minTouchTarget, justifyContent: 'center', marginBottom: spacing['4'] },
  title: { fontFamily: fontFamily.heading, fontSize: fontSize['3xl'], color: colors.text },
  subtitle: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.base,
    color: colors.textMuted,
    marginTop: spacing['2'],
    lineHeight: fontSize.base * 1.5,
  },
  form: { gap: spacing['4'], marginTop: spacing['6'], marginBottom: spacing['6'] },
  row: { flexDirection: 'row', gap: spacing['3'] },
  flex: { flex: 1 },
  group: { gap: spacing['2'] },
  label: { fontFamily: fontFamily.bodyMedium, fontSize: fontSize.sm, color: colors.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing['2'] },
  error: { fontFamily: fontFamily.body, fontSize: fontSize.xs, color: colors.danger },
  small: { fontFamily: fontFamily.body, fontSize: fontSize.sm, color: colors.textMuted },
  formError: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.sm,
    color: colors.danger,
    textAlign: 'center',
    marginBottom: spacing['4'],
  },
});
