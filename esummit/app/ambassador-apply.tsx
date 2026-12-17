/**
 * Apply to be a Campus Ambassador — /ambassador-apply (mobile-api-v1.md §14.2).
 *   College, Year of study (optional), City, Phone, Instagram (required), LinkedIn
 *   (optional), Why you want to join (30–2000). College and phone start from the profile.
 *   POST /users/me/ambassador → back to the CA section (now "under review").
 *   Field errors show under each field; ONBOARDING_REQUIRED, APPLICATIONS_CLOSED and
 *   ALREADY_APPLIED show the server's message above the button.
 */

import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { api } from '../src/api/client';
import { BackTitle, Input, KeyboardScrollView, TactileButton } from '../src/components';
import { applicationProblems } from '../src/features/ambassador/ambassadorModel';
import { errorMessage, fieldErrors } from '../src/lib/errors';
import { selectUser, useAuthStore } from '../src/store/authStore';
import { colors, fontFamily, screenPadding, spacing } from '../src/theme';

export default function AmbassadorApplyScreen(): React.JSX.Element {
  const user = useAuthStore(selectUser);
  const queryClient = useQueryClient();
  const [college, setCollege] = useState(user?.instituteName ?? '');
  const [yearOfStudy, setYear] = useState('');
  const [city, setCity] = useState('');
  const [phone, setPhone] = useState(user?.phoneNumber ?? '');
  const [instagram, setInstagram] = useState('');
  const [linkedin, setLinkedin] = useState('');
  const [motivation, setMotivation] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (busy) return;
    const body = {
      college: college.trim(),
      ...(yearOfStudy.trim() ? { yearOfStudy: yearOfStudy.trim() } : {}),
      city: city.trim(),
      phone: phone.trim(),
      instagram: instagram.trim(),
      ...(linkedin.trim() ? { linkedin: linkedin.trim() } : {}),
      motivation: motivation.trim(),
    };
    const problems = applicationProblems(body);
    setErrors(problems);
    setError(null);
    if (Object.keys(problems).length) return;
    setBusy(true);
    try {
      const res = await api.applyAmbassador(body);
      queryClient.setQueryData(['ambassador', user?.id ?? 'guest'], res);
      router.back();
    } catch (err) {
      const fields = fieldErrors(err);
      setErrors(fields);
      if (!Object.keys(fields).length) setError(errorMessage(err, 'Could not send your application. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <KeyboardScrollView style={styles.flex} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <BackTitle title="Apply" size={40} />
        <View style={styles.body}>
          <Input label="College" value={college} onChangeText={setCollege} error={errors.college} maxLength={160} />
          <Input label="Year of study (optional)" placeholder="2nd year" value={yearOfStudy} onChangeText={setYear} error={errors.yearOfStudy} maxLength={40} />
          <Input label="City" value={city} onChangeText={setCity} error={errors.city} maxLength={80} />
          <Input label="Phone" value={phone} onChangeText={setPhone} error={errors.phone} keyboardType="phone-pad" maxLength={20} />
          <Input label="Instagram ID" placeholder="@yourname" value={instagram} onChangeText={setInstagram} error={errors.instagram} autoCapitalize="none" autoCorrect={false} maxLength={200} />
          <Input label="LinkedIn (optional)" placeholder="Link or username" value={linkedin} onChangeText={setLinkedin} error={errors.linkedin} autoCapitalize="none" autoCorrect={false} maxLength={200} />
          <View style={styles.field}>
            <Text style={styles.label}>Why do you want to join?</Text>
            <TextInput
              value={motivation}
              onChangeText={setMotivation}
              multiline
              maxLength={2000}
              placeholder="At least 30 characters"
              placeholderTextColor={colors.textTertiary}
              accessibilityLabel="Why do you want to join?"
              style={[styles.area, errors.motivation ? styles.areaError : null]}
            />
            {errors.motivation ? <Text style={styles.fieldError}>{errors.motivation}</Text> : null}
            <Text style={styles.counter}>{motivation.trim().length} / 2000</Text>
          </View>
          {error ? (
            <Text style={styles.error} accessibilityLiveRegion="polite">
              {error}
            </Text>
          ) : null}
          <TactileButton label="Send application" size="lg" fullWidth loading={busy} onPress={() => void submit()} />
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
  field: { gap: spacing['2'] },
  label: { fontFamily: fontFamily.bodySemiBold, fontSize: 15, color: colors.text },
  area: {
    minHeight: 140,
    textAlignVertical: 'top',
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.transparent,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontFamily: fontFamily.body,
    fontSize: 16,
    lineHeight: 22,
    color: colors.text,
  },
  areaError: { borderColor: colors.danger },
  fieldError: { fontFamily: fontFamily.body, fontSize: 13, color: colors.danger },
  counter: { alignSelf: 'flex-end', fontFamily: fontFamily.body, fontSize: 12, color: colors.textTertiary },
  error: { fontFamily: fontFamily.body, fontSize: 14, lineHeight: 20, color: colors.danger },
});
