/**
 * Apply as an influencer (mobile-app-guide.md §9A.3, mobile-api-v1.md §16.6): a full-screen
 * sheet over the event screen, one step at a time with Next (checks that step) and Back
 * (keeps what was typed):
 *   1 Your details: name you create under (2–80), about your content (20–500)
 *   2 Your platforms: up to 5 ticks; per platform the account ID or link, optional
 *     followers (Subscribers for YouTube), the name for Other, and "My main platform"
 *   3 Your category: one card per category (skipped when there are none)
 *   Send application → POST /events/{slug}/register { influencer }, main platform first.
 *   Server errors show inside the sheet, on the step they belong to. No photo upload.
 */

import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Check, Circle, CircleDot, X } from 'lucide-react-native';
import { api } from '../../api/client';
import { Checkbox, IconButton, Input, KeyboardScrollView, SoftButton, TactileButton } from '../../components';
import { AppApiError, errorMessage, fieldErrors } from '../../lib/errors';
import type { CategoryOption } from '../../lib/schemas';
import { colors, fontFamily, iconStroke, radius, screenPadding, spacing } from '../../theme';
import {
  MAX_PLATFORMS,
  PLATFORMS,
  applicationBody,
  stepForError,
  stepProblems,
  type ApplyDraft,
} from './influencerModel';

const EMPTY: ApplyDraft = { displayName: '', bio: '', platforms: [], details: {}, main: null, categoryId: null };

export function InfluencerApplySheet({
  visible,
  slug,
  categories,
  onClose,
  onSent,
}: {
  visible: boolean;
  slug: string;
  categories: CategoryOption[];
  onClose: () => void;
  onSent: () => void;
}): React.JSX.Element {
  const hasCategories = categories.length > 0;
  const steps = hasCategories ? 3 : 2;
  const [step, setStep] = useState(1);
  const [d, setD] = useState<ApplyDraft>(EMPTY);
  const [problems, setProblems] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const detail = (key: string) => d.details[key] ?? { value: '', followers: '', name: '' };
  const setDetail = (key: string, patch: Partial<ApplyDraft['details'][string]>) =>
    setD((x) => ({ ...x, details: { ...x.details, [key]: { ...detail(key), ...patch } } }));
  const toggle = (key: string, on: boolean) =>
    setD((x) => {
      if (on && x.platforms.length >= MAX_PLATFORMS) return x;
      const platforms = on ? [...x.platforms, key] : x.platforms.filter((k) => k !== key);
      const main = x.main && platforms.includes(x.main) ? x.main : platforms[0] ?? null;
      return { ...x, platforms, main };
    });

  const next = async () => {
    const found = stepProblems(step, d, hasCategories);
    setProblems(found);
    setError(null);
    if (Object.keys(found).length) return;
    if (step < steps) {
      setStep(step + 1);
      return;
    }
    setBusy(true);
    try {
      await api.applyAsInfluencer(slug, applicationBody(d, hasCategories));
      setD(EMPTY);
      setStep(1);
      onSent();
    } catch (err) {
      const fields = fieldErrors(err);
      const firstPath = Object.keys(fields)[0] ?? null;
      const message = err instanceof AppApiError ? err.message : errorMessage(err);
      const target = stepForError(firstPath, firstPath ? fields[firstPath] : message);
      if (target) setStep(target);
      setError(firstPath ? fields[firstPath] : message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose} presentationStyle="fullScreen">
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.top}>
          <Text style={styles.title}>Apply as an influencer</Text>
          <IconButton icon={X} onPress={onClose} accessibilityLabel="Close" />
        </View>
        <View style={styles.stepper} accessibilityLabel={`Step ${step} of ${steps}`}>
          {['Your details', 'Your platforms', 'Your category'].slice(0, steps).map((label, i) => (
            <View key={label} style={styles.stepItem}>
              <View style={[styles.stepDot, i + 1 <= step && styles.stepDotOn]}>
                <Text style={[styles.stepNo, i + 1 <= step && styles.stepNoOn]}>{i + 1}</Text>
              </View>
              <Text style={[styles.stepLabel, i + 1 === step && styles.stepLabelOn]} numberOfLines={1}>
                {label}
              </Text>
            </View>
          ))}
        </View>
        <KeyboardScrollView style={styles.flex} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {error ? (
            <Text style={styles.error} accessibilityLiveRegion="polite">
              {error}
            </Text>
          ) : null}

          {step === 1 ? (
            <>
              <Input
                label="Name you create under"
                placeholder="Channel or page name"
                value={d.displayName}
                onChangeText={(t) => setD((x) => ({ ...x, displayName: t }))}
                error={problems.displayName}
                maxLength={80}
              />
              <Text style={styles.label}>About your content</Text>
              <TextInput
                value={d.bio}
                onChangeText={(t) => setD((x) => ({ ...x, bio: t }))}
                multiline
                maxLength={500}
                placeholder="Shown on your voting card (20–500 characters)"
                placeholderTextColor={colors.textTertiary}
                accessibilityLabel="About your content"
                style={[styles.area, problems.bio ? styles.areaError : null]}
              />
              {problems.bio ? <Text style={styles.fieldError}>{problems.bio}</Text> : null}
              <Text style={styles.counter}>{d.bio.trim().length} / 500</Text>
            </>
          ) : null}

          {step === 2 ? (
            <>
              <Text style={styles.label}>Where do you create content?</Text>
              <Text style={styles.hint}>Tick up to {MAX_PLATFORMS}. Pick one as your main platform.</Text>
              {problems.platforms ? <Text style={styles.fieldError}>{problems.platforms}</Text> : null}
              {PLATFORMS.map((p) => {
                const on = d.platforms.includes(p.key);
                const v = detail(p.key);
                return (
                  <View key={p.key} style={[styles.platform, on && styles.platformOn]}>
                    <Checkbox checked={on} onChange={(c) => toggle(p.key, c)} label={p.label} />
                    {on ? (
                      <View style={styles.platformFields}>
                        {p.key === 'OTHER' ? (
                          <Input
                            label="Platform name"
                            value={v.name}
                            onChangeText={(t) => setDetail(p.key, { name: t })}
                            error={problems[`${p.key}.name`]}
                            maxLength={40}
                          />
                        ) : null}
                        <Input
                          label="Account ID or link"
                          placeholder={p.placeholder}
                          value={v.value}
                          onChangeText={(t) => setDetail(p.key, { value: t })}
                          error={problems[`${p.key}.value`]}
                          autoCapitalize="none"
                          autoCorrect={false}
                        />
                        <Input
                          label={`${p.followersLabel} (optional)`}
                          placeholder="e.g. 45K"
                          value={v.followers}
                          onChangeText={(t) => setDetail(p.key, { followers: t })}
                          error={problems[`${p.key}.followers`]}
                          autoCapitalize="characters"
                          maxLength={20}
                        />
                        <Pressable
                          onPress={() => setD((x) => ({ ...x, main: p.key }))}
                          accessibilityRole="radio"
                          accessibilityState={{ checked: d.main === p.key }}
                          style={styles.mainRow}
                        >
                          {d.main === p.key ? (
                            <CircleDot size={20} color={colors.accentText} strokeWidth={iconStroke} />
                          ) : (
                            <Circle size={20} color={colors.textTertiary} strokeWidth={iconStroke} />
                          )}
                          <Text style={styles.mainText}>My main platform</Text>
                        </Pressable>
                      </View>
                    ) : null}
                  </View>
                );
              })}
            </>
          ) : null}

          {step === 3 && hasCategories ? (
            <>
              <Text style={styles.hint}>
                Pick the category you want to be voted in. Once the E-Summit team approves your application, voters will
                find you there.
              </Text>
              {problems.category ? <Text style={styles.fieldError}>{problems.category}</Text> : null}
              {categories.map((c) => {
                const on = d.categoryId === c.id;
                return (
                  <Pressable
                    key={c.id}
                    onPress={() => setD((x) => ({ ...x, categoryId: c.id }))}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: on }}
                    style={[styles.category, on && styles.platformOn]}
                  >
                    <View style={styles.flex}>
                      <Text style={styles.categoryName}>{c.name}</Text>
                      {c.description ? <Text style={styles.hint}>{c.description}</Text> : null}
                    </View>
                    {on ? <Check size={20} color={colors.accentText} strokeWidth={iconStroke} /> : null}
                  </Pressable>
                );
              })}
            </>
          ) : null}
        </KeyboardScrollView>
        <View style={styles.footer}>
          {step > 1 ? <SoftButton label="Back" onPress={() => setStep(step - 1)} disabled={busy} /> : <View />}
          <TactileButton
            label={step === steps ? 'Send application' : 'Next'}
            loading={busy}
            onPress={() => void next()}
          />
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: screenPadding,
    paddingVertical: spacing['3'],
  },
  title: { fontFamily: fontFamily.bodySemiBold, fontSize: 20, color: colors.text, flex: 1 },
  stepper: { flexDirection: 'row', gap: spacing['2'], paddingHorizontal: screenPadding, marginBottom: spacing['3'] },
  stepItem: { flex: 1, alignItems: 'center', gap: 4 },
  stepDot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  stepDotOn: { backgroundColor: colors.accent },
  stepNo: { fontFamily: fontFamily.bodySemiBold, fontSize: 13, color: colors.textTertiary },
  stepNoOn: { color: colors.onAccent },
  stepLabel: { fontFamily: fontFamily.body, fontSize: 12, color: colors.textTertiary },
  stepLabelOn: { color: colors.text },
  content: { paddingHorizontal: screenPadding, paddingBottom: spacing['10'], gap: spacing['3'] },
  label: { fontFamily: fontFamily.bodySemiBold, fontSize: 15, color: colors.text },
  hint: { fontFamily: fontFamily.body, fontSize: 13, lineHeight: 19, color: colors.textSecondary },
  area: {
    minHeight: 130,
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
  counter: { alignSelf: 'flex-end', fontFamily: fontFamily.body, fontSize: 12, color: colors.textTertiary },
  fieldError: { fontFamily: fontFamily.body, fontSize: 13, color: colors.danger },
  error: { fontFamily: fontFamily.body, fontSize: 14, lineHeight: 20, color: colors.danger },
  platform: {
    backgroundColor: colors.surface,
    borderRadius: radius.list,
    padding: 12,
    gap: spacing['3'],
    borderWidth: 1,
    borderColor: colors.transparent,
  },
  platformOn: { borderColor: colors.accent },
  platformFields: { gap: spacing['3'] },
  mainRow: { flexDirection: 'row', alignItems: 'center', gap: spacing['2'], paddingVertical: 4 },
  mainText: { fontFamily: fontFamily.bodyMedium, fontSize: 14, color: colors.text },
  category: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing['3'],
    backgroundColor: colors.surface,
    borderRadius: radius.list,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.transparent,
  },
  categoryName: { fontFamily: fontFamily.bodySemiBold, fontSize: 16, color: colors.text },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: screenPadding,
    paddingVertical: spacing['3'],
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
});
