/**
 * Scanner screen pieces (mobile-api-v1.md §18.3–18.6, mobile-app-guide.md §9C).
 * The server decides everything; these only show its answers.
 *
 *   ResultCard     big green "Allowed" / red "Not allowed" (or green "Marked in"), the
 *                  server's message, photo or first letter, name, college, masked email,
 *                  the pass and its days (gate) or "Team X: 2 of 4 in" (events), the
 *                  by-hand note, and "Undo this entry".
 *   ModePicker     the "Scanning for" dropdown.
 *   ReasonSheet    asks for a reason (3–300 characters) before Undo / Mark present.
 *   PeopleSearch   "Can't scan? Find the person": search, status label, Mark present.
 *   RecentList     the last 10 entries, each with Undo.
 */

import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Check, ChevronDown, CircleCheck, CircleX, Search, X } from 'lucide-react-native';
import { api, type ScanTarget } from '../../api/client';
import { Badge, Input, KeyboardScrollView, SoftButton, TactileButton, type BadgeTone } from '../../components';
import { errorMessage } from '../../lib/errors';
import { initials } from '../../lib/format';
import type {
  ScanEntry,
  ScannerEntryRow,
  ScannerModeOption,
  ScannerPersonMatch,
  ScanPerson,
} from '../../lib/schemas';
import { colors, fontFamily, iconStroke, radius, spacing, tints, typography } from '../../theme';
import { validDaysLabel } from '../passes/validDays';
import { GIVE_PASS_REASONS } from './givePassModel';
import { modeKey, modeLabel } from './scannerMode';

export const REASON_MIN = 3;
export const REASON_MAX = 300;

/** "10:32 am", India time (the summit's clock). */
export function istTime(iso: string): string {
  try {
    return new Date(iso)
      .toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' })
      .toLowerCase();
  } catch {
    return '';
  }
}

// ─── Result card ──────────────────────────────────────────────────────────────

export interface ResultView {
  tone: 'allowed' | 'denied' | 'marked';
  message: string;
  person: ScanPerson | null;
  entry: ScanEntry | null;
  pass?: { name: string; days: string[] } | null;
  team?: { name: string; membersIn: number; membersTotal: number } | null;
  /** §18.3 refusal reason (null when allowed). */
  reason?: string | null;
}

const TONE = {
  allowed: { title: 'Allowed', color: colors.success, bg: tints.success, icon: CircleCheck },
  marked: { title: 'Marked in', color: colors.success, bg: tints.success, icon: CircleCheck },
  denied: { title: 'Not allowed', color: colors.danger, bg: tints.danger, icon: CircleX },
} as const;

export function ResultCard({
  view,
  onUndo,
  onGivePass,
}: {
  view: ResultView;
  onUndo?: () => void;
  /** §18.8: only passed when the scanner may give passes. */
  onGivePass?: () => void;
}): React.JSX.Element {
  const t = TONE[view.tone];
  const Icon = t.icon;
  const days = view.pass ? validDaysLabel(view.pass.days) : null;
  return (
    <View style={styles.result} accessibilityLiveRegion="assertive">
      <View style={[styles.resultHead, { backgroundColor: t.bg }]}>
        <Icon size={32} color={t.color} strokeWidth={iconStroke} />
        <Text maxFontSizeMultiplier={1.3} style={[styles.resultTitle, { color: t.color }]} accessibilityRole="header">
          {t.title}
        </Text>
      </View>
      <View style={styles.resultBody}>
        <Text style={styles.resultMessage}>{view.message}</Text>
        {view.person ? <PersonLine person={view.person} /> : null}
        {view.pass ? (
          <Text style={styles.resultMeta}>
            {view.pass.name}
            {days ? `, ${days}` : ''}
          </Text>
        ) : null}
        {view.team ? (
          <Text style={styles.resultMeta}>
            {view.team.name}: {view.team.membersIn} of {view.team.membersTotal} in
          </Text>
        ) : null}
        {view.entry?.method === 'MANUAL' ? (
          <Text style={styles.resultMeta}>
            Marked by hand{view.entry.markedBy ? ` by ${view.entry.markedBy}` : ''}
            {view.entry.reason ? `: ${view.entry.reason}` : ''}
          </Text>
        ) : null}
        {view.entry && onUndo ? <TextAction label="Undo this entry" onPress={onUndo} danger /> : null}
        {onGivePass && view.tone === 'denied' && view.person && view.reason && GIVE_PASS_REASONS.has(view.reason) ? (
          <SoftButton label="Give a pass" onPress={onGivePass} accessibilityLabel={`Give ${view.person.name} a pass`} />
        ) : null}
      </View>
    </View>
  );
}

export function PersonLine({ person, compact }: { person: ScanPerson; compact?: boolean }): React.JSX.Element {
  const size = compact ? 40 : 52;
  return (
    <View style={styles.person}>
      {person.photoUrl ? (
        <Image
          source={{ uri: person.photoUrl }}
          style={{ width: size, height: size, borderRadius: size / 2 }}
          accessibilityIgnoresInvertColors
        />
      ) : (
        <View style={[styles.initial, { width: size, height: size, borderRadius: size / 2 }]}>
          <Text style={[styles.initialText, compact && styles.initialSmall]}>{initials(person.name).slice(0, 1) || '?'}</Text>
        </View>
      )}
      <View style={styles.personText}>
        <Text style={[styles.personName, compact && styles.personNameSmall]} numberOfLines={2}>
          {person.name}
        </Text>
        {person.college ? (
          <Text style={styles.personSub} numberOfLines={1}>
            {person.college}
          </Text>
        ) : null}
        {person.email ? (
          <Text style={styles.personSub} numberOfLines={1}>
            {person.email}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

function TextAction({ label, onPress, danger }: { label: string; onPress: () => void; danger?: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" hitSlop={6} style={styles.textAction}>
      <Text style={[styles.textActionLabel, danger && { color: colors.danger }]}>{label}</Text>
    </Pressable>
  );
}

// ─── Mode picker ──────────────────────────────────────────────────────────────

export function ModePicker({
  modes,
  value,
  onChange,
}: {
  modes: ScannerModeOption[];
  value: ScannerModeOption;
  onChange: (o: ScannerModeOption) => void;
}): React.JSX.Element {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`Scanning for: ${modeLabel(value)}. Change`}
        style={({ pressed }) => [styles.picker, pressed && styles.pressed]}
      >
        <View style={styles.pickerText}>
          <Text style={styles.pickerLabel}>Scanning for</Text>
          <Text style={styles.pickerValue} numberOfLines={1}>
            {modeLabel(value)}
          </Text>
        </View>
        <ChevronDown size={20} color={colors.accent} strokeWidth={iconStroke} />
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)} statusBarTranslucent>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)} accessibilityRole="button" accessibilityLabel="Close" />
        <View style={styles.sheetCenter} pointerEvents="box-none">
          <View style={styles.sheet}>
            <Text maxFontSizeMultiplier={1.3} style={styles.sheetTitle} accessibilityRole="header">
              Scanning for
            </Text>
            <ScrollView style={styles.modeScroll} contentContainerStyle={styles.modeList}>
              {modes.map((m, i) => {
                const selected = modeKey(m) === modeKey(value);
                return (
                  <Pressable
                    key={modeKey(m)}
                    onPress={() => {
                      setOpen(false);
                      if (!selected) onChange(m);
                    }}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    style={({ pressed }) => [styles.modeRow, i > 0 && styles.modeDivider, pressed && styles.pressed]}
                  >
                    <Text style={[styles.modeText, selected && styles.modeTextSelected]}>{modeLabel(m)}</Text>
                    {selected ? <Check size={20} color={colors.accent} strokeWidth={iconStroke} /> : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}

// ─── Reason box ───────────────────────────────────────────────────────────────

export function ReasonSheet({
  visible,
  title,
  hint,
  confirmLabel,
  placeholder,
  onSubmit,
  onClose,
}: {
  visible: boolean;
  title: string;
  hint: string;
  confirmLabel: string;
  placeholder: string;
  /** Throw to keep the box open; the error's message is shown. */
  onSubmit: (reason: string) => Promise<void>;
  onClose: () => void;
}): React.JSX.Element {
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (visible) {
      setReason('');
      setError(null);
      setBusy(false);
    }
  }, [visible]);

  const submit = async () => {
    const r = reason.trim();
    if (r.length < REASON_MIN) return setError(`Give a reason (at least ${REASON_MIN} characters).`);
    setBusy(true);
    setError(null);
    try {
      await onSubmit(r);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={busy ? undefined : onClose} statusBarTranslucent>
      <Pressable style={styles.backdrop} onPress={busy ? undefined : onClose} accessibilityRole="button" accessibilityLabel="Cancel" />
      <View style={styles.sheetBottom} pointerEvents="box-none">
        <View style={styles.reasonSheet}>
          <KeyboardScrollView contentContainerStyle={styles.reasonBody}>
            <View style={styles.reasonHead}>
              <Text maxFontSizeMultiplier={1.3} style={styles.sheetTitle} accessibilityRole="header">
                {title}
              </Text>
              <Pressable onPress={onClose} disabled={busy} accessibilityRole="button" accessibilityLabel="Cancel" hitSlop={12}>
                <X size={22} color={colors.accent} strokeWidth={iconStroke} />
              </Pressable>
            </View>
            <Text style={styles.reasonHint}>{hint}</Text>
            <Input
              label="Reason"
              placeholder={placeholder}
              value={reason}
              onChangeText={(t) => {
                setReason(t);
                if (error) setError(null);
              }}
              maxLength={REASON_MAX}
              autoFocus
              error={error ?? undefined}
              returnKeyType="done"
              onSubmitEditing={() => void submit()}
            />
            <TactileButton label={confirmLabel} onPress={() => void submit()} loading={busy} disabled={busy} size="lg" fullWidth />
          </KeyboardScrollView>
        </View>
      </View>
    </Modal>
  );
}

// ─── Find the person ──────────────────────────────────────────────────────────

const STATUS: Record<string, { label: string; tone: BadgeTone }> = {
  ALREADY_ENTERED: { label: 'Already entered', tone: 'neutral' },
  HAS_PASS_TODAY: { label: 'Has a pass for today', tone: 'success' },
  PASS_NOT_TODAY: { label: 'Pass not for today', tone: 'warning' },
  NO_PASS: { label: 'No pass', tone: 'danger' },
  ALREADY_IN: { label: 'Already in', tone: 'neutral' },
  CAN_ENTER: { label: 'Can enter', tone: 'success' },
  NOT_REGISTERED: { label: 'Not registered', tone: 'danger' },
  NOT_QUALIFIED: { label: 'Not qualified', tone: 'warning' },
  TEAM_DISQUALIFIED: { label: 'Team disqualified', tone: 'danger' },
  NO_EVENT_PASS: { label: 'No event pass', tone: 'danger' },
  EVENT_PASS_ONLY: { label: 'Only another event pass', tone: 'warning' },
};

/** Waits for typing to pause before searching. */
function useDebounced(value: string, ms: number): string {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

export function PeopleSearch({
  target,
  targetKey,
  onMark,
  onGivePass,
  refreshToken,
}: {
  target: ScanTarget;
  targetKey: string;
  onMark: (person: ScanPerson) => void;
  /** §18.8: only passed when the scanner may give passes. */
  onGivePass?: (person: ScanPerson) => void;
  /** Changes after a mark / undo, to reload the statuses. */
  refreshToken: number;
}): React.JSX.Element {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const query = useDebounced(q.trim(), 400);
  const enabled = open && query.length >= 2;

  const people = useQuery({
    queryKey: ['scannerPeople', targetKey, query, refreshToken],
    queryFn: () => api.findPeople(target, query),
    enabled,
    retry: false,
  });

  return (
    <View style={styles.block}>
      <Pressable
        onPress={() => setOpen((o) => !o)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        style={styles.disclosure}
      >
        <Text style={styles.blockTitle}>Can't scan? Find the person</Text>
        <ChevronDown
          size={20}
          color={colors.accent}
          strokeWidth={iconStroke}
          style={{ transform: [{ rotate: open ? '180deg' : '0deg' }] }}
        />
      </Pressable>
      {open ? (
        <View style={styles.searchBody}>
          <Text style={styles.explain}>
            Marking by hand skips the checks (pass, registration). Give a reason; it's saved with your name.
          </Text>
          <Input
            filled
            value={q}
            onChangeText={setQ}
            placeholder="Name or full email"
            autoCapitalize="none"
            autoCorrect={false}
            leftIcon={<Search size={18} color={colors.textTertiary} strokeWidth={iconStroke} />}
          />
          {!enabled ? (
            <Text style={styles.explain}>Type at least 2 letters. A full email address finds any account.</Text>
          ) : people.isPending ? (
            <ActivityIndicator color={colors.accentText} style={styles.loader} />
          ) : people.isError ? (
            <Text style={styles.errorText}>{errorMessage(people.error, 'No connection, try again.')}</Text>
          ) : people.data.people.length === 0 ? (
            <Text style={styles.explain}>Nobody found. Try their full email address.</Text>
          ) : (
            <View style={styles.list}>
              {people.data.people.map((p, i) => (
                <PersonMatchRow
                  key={p.person.id}
                  match={p}
                  first={i === 0}
                  onMark={() => onMark(p.person)}
                  onGivePass={onGivePass ? () => onGivePass(p.person) : undefined}
                />
              ))}
            </View>
          )}
        </View>
      ) : null}
    </View>
  );
}

function PersonMatchRow({
  match,
  first,
  onMark,
  onGivePass,
}: {
  match: ScannerPersonMatch;
  first: boolean;
  onMark: () => void;
  onGivePass?: () => void;
}) {
  const status = STATUS[match.status] ?? { label: match.status, tone: 'neutral' as BadgeTone };
  return (
    <View style={[styles.row, !first && styles.rowDivider]}>
      <PersonLine person={match.person} compact />
      <View style={styles.rowFoot}>
        <Badge label={status.label} tone={status.tone} />
        {match.entry ? (
          <Text style={styles.rowTime}>In at {istTime(match.entry.at)}</Text>
        ) : (
          <SoftButton label="Mark present" onPress={onMark} accessibilityLabel={`Mark ${match.person.name} present`} />
        )}
      </View>
      {onGivePass ? (
        <SoftButton
          label={GIVE_PASS_REASONS.has(match.status) ? 'Give a pass' : 'Passes'}
          onPress={onGivePass}
          accessibilityLabel={`${GIVE_PASS_REASONS.has(match.status) ? 'Give a pass to' : 'Passes of'} ${match.person.name}`}
        />
      ) : null}
    </View>
  );
}

// ─── Recent ───────────────────────────────────────────────────────────────────

export function RecentList({
  entries,
  loading,
  onUndo,
}: {
  entries: ScannerEntryRow[];
  loading: boolean;
  onUndo: (entry: ScannerEntryRow) => void;
}): React.JSX.Element {
  return (
    <View style={styles.block}>
      <Text style={[styles.blockTitle, styles.blockTitlePad]}>Recent</Text>
      {loading && entries.length === 0 ? (
        <ActivityIndicator color={colors.accentText} style={styles.loader} />
      ) : entries.length === 0 ? (
        <Text style={[styles.explain, styles.blockPad]}>No entries yet.</Text>
      ) : (
        <View style={styles.list}>
          {entries.map((e, i) => (
            <View key={e.id} style={[styles.recentRow, i > 0 && styles.rowDivider]}>
              <View style={styles.recentText}>
                <Text style={styles.recentName} numberOfLines={1}>
                  {e.person.name}
                </Text>
                <Text style={styles.personSub} numberOfLines={1}>
                  {[istTime(e.at), e.method === 'MANUAL' ? 'by hand' : null, e.pass].filter(Boolean).join(', ')}
                </Text>
              </View>
              <TextAction label="Undo" onPress={() => onUndo(e)} danger />
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.75 },

  result: { borderRadius: radius.card, overflow: 'hidden', backgroundColor: colors.surface },
  resultHead: { flexDirection: 'row', alignItems: 'center', gap: spacing['3'], paddingHorizontal: 18, paddingVertical: 16 },
  resultTitle: { fontFamily: fontFamily.display, fontSize: 40, lineHeight: 42 },
  resultBody: { padding: 18, gap: spacing['3'] },
  resultMessage: { fontFamily: fontFamily.bodySemiBold, fontSize: 16, lineHeight: 23, color: colors.text },
  resultMeta: { fontFamily: fontFamily.body, fontSize: 14, lineHeight: 20, color: colors.textSecondary },

  person: { flexDirection: 'row', alignItems: 'center', gap: spacing['3'] },
  initial: { backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  initialText: { fontFamily: fontFamily.display, fontSize: 24, color: colors.onAccent },
  initialSmall: { fontSize: 18 },
  personText: { flex: 1, gap: 1 },
  personName: { fontFamily: fontFamily.bodyBold, fontSize: 17, color: colors.text },
  personNameSmall: { fontSize: 15 },
  personSub: { fontFamily: fontFamily.body, fontSize: 13, lineHeight: 18, color: colors.textSecondary },

  textAction: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  textActionLabel: { fontFamily: fontFamily.bodySemiBold, fontSize: 14, color: colors.accentText },

  picker: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing['3'],
    minHeight: 60,
    paddingHorizontal: 16,
    borderRadius: radius.input,
    backgroundColor: colors.surface,
  },
  pickerText: { flex: 1, gap: 1 },
  pickerLabel: { fontFamily: fontFamily.bodyMedium, fontSize: 12, color: colors.textTertiary },
  pickerValue: { fontFamily: fontFamily.bodySemiBold, fontSize: 16, color: colors.text },

  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: colors.overlay },
  sheetCenter: { flex: 1, justifyContent: 'center', padding: spacing['5'] },
  sheetBottom: { flex: 1, justifyContent: 'flex-end' },
  sheet: { maxHeight: '75%', backgroundColor: colors.surface, borderRadius: radius.cardLg, paddingTop: spacing['5'] },
  sheetTitle: { ...typography.sectionTitle, color: colors.text, paddingHorizontal: spacing['5'] },
  modeScroll: { flexShrink: 1 },
  modeList: { paddingVertical: spacing['3'] },
  modeRow: { flexDirection: 'row', alignItems: 'center', gap: spacing['3'], minHeight: 54, paddingHorizontal: spacing['5'] },
  modeDivider: { borderTopWidth: 1, borderTopColor: colors.divider },
  modeText: { flex: 1, fontFamily: fontFamily.bodyMedium, fontSize: 15, color: colors.textSecondary },
  modeTextSelected: { fontFamily: fontFamily.bodySemiBold, color: colors.text },

  reasonSheet: {
    maxHeight: '90%',
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
  },
  reasonBody: { padding: spacing['5'], paddingBottom: spacing['8'], gap: spacing['4'] },
  reasonHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginHorizontal: -spacing['5'] },
  reasonHint: { fontFamily: fontFamily.body, fontSize: 14, lineHeight: 20, color: colors.textSecondary },

  block: { backgroundColor: colors.surface, borderRadius: radius.list, overflow: 'hidden' },
  blockTitle: { flex: 1, fontFamily: fontFamily.bodyBold, fontSize: 15, color: colors.text },
  blockTitlePad: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 4 },
  blockPad: { paddingHorizontal: 16, paddingBottom: 16 },
  disclosure: { flexDirection: 'row', alignItems: 'center', minHeight: 56, paddingHorizontal: 16 },
  searchBody: { paddingHorizontal: 16, paddingBottom: 16, gap: spacing['3'] },
  explain: { fontFamily: fontFamily.body, fontSize: 13.5, lineHeight: 19, color: colors.textSecondary },
  errorText: { fontFamily: fontFamily.bodyMedium, fontSize: 14, color: colors.danger },
  loader: { paddingVertical: spacing['4'] },
  list: { marginTop: spacing['1'] },
  row: { paddingVertical: spacing['3'], gap: spacing['2'] },
  rowDivider: { borderTopWidth: 1, borderTopColor: colors.divider },
  rowFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing['2'], flexWrap: 'wrap' },
  rowTime: { fontFamily: fontFamily.body, fontSize: 13, color: colors.textSecondary },
  recentRow: { flexDirection: 'row', alignItems: 'center', gap: spacing['3'], paddingHorizontal: 16, paddingVertical: 6 },
  recentText: { flex: 1, gap: 1 },
  recentName: { fontFamily: fontFamily.bodySemiBold, fontSize: 15, color: colors.text },
});
