import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '../../api/client';
import { AppApiError, errorMessage } from '../../lib/errors';
import type { AnswerInput, EventQuestions as EventQuestionsData } from '../../lib/schemas';
import { colors, fontFamily, radius, spacing } from '../../theme';

type Draft = Record<string, { text: string; options: string[]; kind: string; prompt: string }>;

function reconcile(questions: EventQuestionsData, previous: Draft): Draft {
  const next: Draft = {};
  for (const question of questions.items) {
    const old = previous[question.id]?.kind === question.kind && previous[question.id]?.prompt === question.prompt
      ? previous[question.id] : null;
    const saved = question.answer;
    next[question.id] = {
      text: old?.text ?? saved?.text ?? '',
      options: (old?.options ?? saved?.options ?? []).filter((option) => question.options.includes(option)),
      kind: question.kind,
      prompt: question.prompt,
    };
  }
  return next;
}

export function EventQuestions({
  visible, slug, questions, onClose, onSaved, onRefresh,
}: {
  visible: boolean;
  slug: string;
  questions: EventQuestionsData;
  onClose: () => void;
  onSaved: () => Promise<unknown> | void;
  onRefresh: () => Promise<unknown> | void;
}): React.JSX.Element {
  const [draft, setDraft] = useState<Draft>(() => reconcile(questions, {}));
  const [index, setIndex] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setDraft((current) => reconcile(questions, current));
    setIndex((current) => Math.min(current, Math.max(questions.items.length - 1, 0)));
  }, [questions]);

  const item = questions.items[index];
  const value = item ? draft[item.id] ?? { text: '', options: [], kind: item.kind, prompt: item.prompt } : null;
  const answered = questions.items.filter((q) => {
    const v = draft[q.id];
    return q.kind === 'TEXT' ? !!v?.text.trim() : !!v?.options.length;
  }).length;

  const update = (id: string, answer: Draft[string]) => {
    setDraft((current) => ({ ...current, [id]: answer }));
    setError(null);
  };
  const submit = async () => {
    const missing = questions.items.findIndex((q) => q.required &&
      (q.kind === 'TEXT' ? !draft[q.id]?.text.trim() : !draft[q.id]?.options.length));
    if (missing >= 0) {
      setIndex(missing);
      setError('Answer this required question before submitting.');
      return;
    }
    const answers: AnswerInput[] = questions.items.map((q) => q.kind === 'TEXT'
      ? { questionId: q.id, text: (draft[q.id]?.text ?? '').trim() }
      : { questionId: q.id, options: draft[q.id]?.options ?? [] });
    setBusy(true);
    setError(null);
    try {
      const saved = await api.saveAnswers(slug, answers);
      setDraft(reconcile(saved.questions, {}));
      try { await onSaved(); } catch { /* The save succeeded; the next refresh can retry. */ }
      onClose();
    } catch (err) {
      setError(errorMessage(err, 'Could not save answers. Please try again.'));
      if (err instanceof AppApiError && ['VALIDATION_ERROR', 'NOT_REGISTERED', 'NOT_TEAM_LEADER'].includes(err.code)) {
        try { await onRefresh(); } catch { /* Keep the local draft for retry. */ }
      }
    } finally {
      setBusy(false);
    }
  };

  return <Modal visible={visible} animationType="slide" onRequestClose={() => !busy && onClose()}>
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <View style={styles.top}>
        <Text style={styles.heading}>{questions.canAnswer ? 'Answer questions' : 'Team answers'}</Text>
        <Pressable onPress={onClose} disabled={busy} accessibilityRole="button"><Text style={styles.action}>Close</Text></Pressable>
      </View>
      <Text style={styles.progress}>Question {questions.items.length ? index + 1 : 0} of {questions.items.length} · {answered} answered</Text>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {item && value ? <>
          <Text style={styles.prompt}>{item.prompt}{item.required ? ' *' : ''}</Text>
          <Text style={styles.hint}>{item.required ? 'Required' : 'Optional'}</Text>
          {item.kind === 'TEXT' ? <TextInput
            value={value.text}
            onChangeText={(text) => update(item.id, { ...value, text })}
            editable={questions.canAnswer && !busy}
            maxLength={2000}
            multiline
            placeholder="Your answer"
            placeholderTextColor={colors.textTertiary}
            style={styles.input}
          /> : item.options.map((option) => {
            const selected = value.options.includes(option);
            return <Pressable
              key={option}
              onPress={() => update(item.id, { ...value, options: item.kind === 'SINGLE_CHOICE'
                ? [option]
                : selected ? value.options.filter((v) => v !== option) : [...value.options, option] })}
              disabled={!questions.canAnswer || busy}
              accessibilityRole={item.kind === 'SINGLE_CHOICE' ? 'radio' : 'checkbox'}
              accessibilityState={{ checked: selected, disabled: !questions.canAnswer || busy }}
              style={[styles.option, selected && styles.selected]}
            ><Text style={styles.optionText}>{selected ? '✓  ' : '○  '}{option}</Text></Pressable>;
          })}
        </> : <Text style={styles.hint}>No questions available.</Text>}
      </ScrollView>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <View style={styles.footer}>
        <Pressable onPress={() => setIndex((i) => Math.max(0, i - 1))} disabled={index === 0 || busy} style={styles.button} accessibilityRole="button">
          <Text style={styles.action}>Back</Text>
        </Pressable>
        {index < questions.items.length - 1 ? <Pressable onPress={() => setIndex((i) => i + 1)} style={styles.button} accessibilityRole="button">
          <Text style={styles.action}>Next</Text>
        </Pressable> : questions.canAnswer && questions.items.length ? <Pressable onPress={() => void submit()} disabled={busy} style={[styles.button, styles.primary]} accessibilityRole="button">
          {busy ? <ActivityIndicator color={colors.text} /> : <Text style={styles.primaryText}>Submit answers</Text>}
        </Pressable> : null}
      </View>
    </SafeAreaView>
  </Modal>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background, padding: spacing['5'] },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heading: { fontFamily: fontFamily.displayBold, fontSize: 28, color: colors.text },
  progress: { fontFamily: fontFamily.bodyMedium, fontSize: 13, color: colors.textSecondary, marginTop: spacing['3'] },
  content: { flexGrow: 1, paddingTop: spacing['8'], gap: spacing['3'] },
  prompt: { fontFamily: fontFamily.bodySemiBold, fontSize: 20, color: colors.text },
  hint: { fontFamily: fontFamily.body, color: colors.textSecondary },
  input: { minHeight: 140, borderWidth: 1, borderColor: colors.divider, borderRadius: radius.list, padding: spacing['4'], color: colors.text, fontFamily: fontFamily.body, textAlignVertical: 'top' },
  option: { borderWidth: 1, borderColor: colors.divider, borderRadius: radius.list, padding: spacing['4'] },
  selected: { borderColor: colors.accent, backgroundColor: colors.surfaceRaised },
  optionText: { fontFamily: fontFamily.bodyMedium, color: colors.text, fontSize: 15 },
  error: { fontFamily: fontFamily.body, color: colors.danger, marginBottom: spacing['2'] },
  footer: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing['3'] },
  button: { minHeight: 48, minWidth: 90, borderRadius: radius.list, backgroundColor: colors.surface, justifyContent: 'center', alignItems: 'center', paddingHorizontal: spacing['4'] },
  primary: { backgroundColor: colors.primary },
  action: { color: colors.accentText, fontFamily: fontFamily.bodySemiBold },
  primaryText: { color: colors.text, fontFamily: fontFamily.bodySemiBold },
});
