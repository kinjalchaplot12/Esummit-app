/**
 * The submission card on the event page (mobile-api-v1.md §5.1, §5.3, §5.4), the same
 * as the website's: for the user's current round (or the event's single submission).
 *
 *   Heading       the round's name, e.g. "PPT submission"
 *   Deadline      "Deadline 21 Dec, 23:59 IST"
 *   Instructions  from the organisers
 *   Latest        what organisers will see: file name (or the Drive link), version, when
 *   Action        FILE: "Upload PPT or PDF" / "Replace file" (picker → upload with progress)
 *                 LINK: a Google Drive link field + "Submit link"
 *                 or, when the user can't: why (only the leader, team not complete, closed)
 * After a submission the page reloads participation, so the rounds list updates too.
 */

import React, { useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Clock, FileText, Link2, Upload } from 'lucide-react-native';
import { api } from '../../api/client';
import { isNetworkError } from '../../api/http';
import { Input, SectionHeader, TactileButton } from '../../components';
import { AppApiError, errorMessage } from '../../lib/errors';
import { colors, fontFamily, iconStroke, radius, spacing } from '../../theme';
import {
  blockedMessage,
  formatBytes,
  isDriveLink,
  istDateTime,
  type SubmissionSlot,
} from './submissionModel';
import { pickSubmissionFile, uploadSubmission, UploadProblem } from './uploadSubmission';

type Phase =
  | { kind: 'idle' }
  | { kind: 'uploading'; fileName: string; progress: number }
  | { kind: 'confirming'; fileName: string };

function messageFor(err: unknown): string {
  if (err instanceof UploadProblem) return err.message;
  if (isNetworkError(err)) return 'No connection, try again.';
  return errorMessage(err);
}

export function SubmissionCard({
  slug,
  slot,
  onSubmitted,
  onQuestionsRequired,
}: {
  slug: string;
  slot: SubmissionSlot;
  onSubmitted: () => Promise<unknown> | void;
  onQuestionsRequired?: () => Promise<unknown> | void;
}): React.JSX.Element {
  const [phase, setPhase] = useState<Phase>({ kind: 'idle' });
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [link, setLink] = useState('');
  const [linkError, setLinkError] = useState<string | null>(null);
  const [sendingLink, setSendingLink] = useState(false);

  const busy = phase.kind !== 'idle' || sendingLink;
  const latest = slot.latest;

  const upload = async () => {
    setError(null);
    setDone(null);
    try {
      const file = await pickSubmissionFile(slot.maxBytes);
      if (!file) return;
      setPhase({ kind: 'uploading', fileName: file.name, progress: 0 });
      const version = await uploadSubmission(slug, file, (progress) => {
        setPhase((p) =>
          p.kind === 'uploading'
            ? progress >= 1
              ? { kind: 'confirming', fileName: p.fileName }
              : { ...p, progress }
            : p,
        );
      });
      setDone(`Submitted ${file.name}. Organisers will see this version (${version}).`);
      await onSubmitted();
    } catch (err) {
      if (err instanceof AppApiError && err.code === 'QUESTIONS_REQUIRED') await onQuestionsRequired?.();
      setError(messageFor(err));
    } finally {
      setPhase({ kind: 'idle' });
    }
  };

  const sendLink = async () => {
    setError(null);
    setDone(null);
    const url = link.trim();
    if (!isDriveLink(url)) {
      setLinkError('Paste a Google Drive or Google Docs link that starts with https://');
      return;
    }
    setLinkError(null);
    setSendingLink(true);
    try {
      const { version } = await api.submitLink(slug, url);
      setLink('');
      setDone(`Link submitted. Organisers will see this version (${version}).`);
      await onSubmitted();
    } catch (err) {
      if (err instanceof AppApiError && err.code === 'QUESTIONS_REQUIRED') await onQuestionsRequired?.();
      setError(messageFor(err));
    } finally {
      setSendingLink(false);
    }
  };

  return (
    <View>
      <SectionHeader title={slot.title} />
      <View style={styles.card}>
        {slot.closesAt ? (
          <View style={styles.line}>
            <Clock size={16} color={colors.accent} strokeWidth={iconStroke} />
            <Text style={styles.lineText}>Deadline {istDateTime(slot.closesAt)}</Text>
          </View>
        ) : null}

        {slot.instructions ? <Text style={styles.body}>{slot.instructions}</Text> : null}

        {/* What organisers will see */}
        {latest ? (
          <Pressable
            disabled={!latest.linkUrl}
            onPress={() => latest.linkUrl && void Linking.openURL(latest.linkUrl).catch(() => undefined)}
            accessibilityRole={latest.linkUrl ? 'link' : 'text'}
            style={styles.latest}
          >
            {latest.linkUrl ? (
              <Link2 size={20} color={colors.accent} strokeWidth={iconStroke} />
            ) : (
              <FileText size={20} color={colors.accent} strokeWidth={iconStroke} />
            )}
            <View style={styles.flex}>
              <Text style={[styles.latestName, latest.linkUrl ? styles.linkText : null]} numberOfLines={2}>
                {latest.linkUrl ? 'Your Drive link' : (latest.fileName ?? 'Your file')}
              </Text>
              <Text style={styles.latestSub}>
                Version {latest.version}, submitted {istDateTime(latest.submittedAt)}
                {latest.fileSizeBytes ? `, ${formatBytes(latest.fileSizeBytes)}` : ''}
              </Text>
            </View>
          </Pressable>
        ) : (
          <Text style={styles.body}>Nothing submitted yet.</Text>
        )}

        {/* Action, or why the user can't */}
        {slot.blocked ? (
          <Text style={styles.notice}>{blockedMessage(slot.blocked)}</Text>
        ) : slot.kind === 'FILE' ? (
          <View style={styles.action}>
            {phase.kind !== 'idle' ? (
              <View style={styles.progressBlock} accessibilityLiveRegion="polite">
                <Text style={styles.progressText} numberOfLines={2}>
                  {phase.kind === 'uploading'
                    ? `Uploading ${phase.fileName}… ${Math.round(phase.progress * 100)}%`
                    : `Checking ${phase.fileName}…`}
                </Text>
                <View style={styles.track}>
                  <View
                    style={[
                      styles.fill,
                      { width: `${phase.kind === 'uploading' ? Math.max(4, phase.progress * 100) : 100}%` },
                    ]}
                  />
                </View>
              </View>
            ) : (
              <TactileButton
                label={latest ? 'Replace file' : 'Upload PPT or PDF'}
                size="lg"
                fullWidth
                onPress={() => void upload()}
                disabled={busy}
                leftIcon={<Upload size={18} color={colors.text} strokeWidth={iconStroke} />}
              />
            )}
            <Text style={styles.hint}>
              PowerPoint (.pptx, .ppt) or PDF, up to {formatBytes(slot.maxBytes)}.
              {latest ? ' A new upload replaces the old one; organisers see the latest.' : ''}
            </Text>
          </View>
        ) : (
          <View style={styles.action}>
            <Input
              label="Google Drive link"
              value={link}
              onChangeText={(t) => {
                setLink(t);
                if (linkError) setLinkError(null);
              }}
              placeholder="https://drive.google.com/…"
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              returnKeyType="send"
              onSubmitEditing={() => void sendLink()}
              error={linkError ?? undefined}
              editable={!busy}
            />
            <Text style={styles.hint}>
              Share the file in Drive as “Anyone with the link can view” first.
              {latest ? ' A new link replaces the old one.' : ''}
            </Text>
            <TactileButton
              label={latest ? 'Replace link' : 'Submit link'}
              size="lg"
              fullWidth
              onPress={() => void sendLink()}
              loading={sendingLink}
              disabled={busy || link.trim().length === 0}
            />
          </View>
        )}

        {error ? (
          <Text style={styles.error} accessibilityLiveRegion="polite">
            {error}
          </Text>
        ) : null}
        {done ? (
          <Text style={styles.done} accessibilityLiveRegion="polite">
            {done}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.list,
    padding: spacing['4'],
    gap: spacing['3'],
  },
  line: { flexDirection: 'row', alignItems: 'center', gap: spacing['2'] },
  lineText: { flex: 1, fontFamily: fontFamily.bodySemiBold, fontSize: 14, color: colors.text },
  body: { fontFamily: fontFamily.body, fontSize: 14, lineHeight: 20, color: colors.textSecondary },
  latest: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing['3'],
    padding: spacing['3'],
    borderRadius: radius.tile,
    backgroundColor: colors.surfaceRaised,
  },
  latestName: { fontFamily: fontFamily.bodySemiBold, fontSize: 15, color: colors.text },
  linkText: { color: colors.accentText },
  latestSub: { fontFamily: fontFamily.body, fontSize: 13, lineHeight: 18, color: colors.textSecondary, marginTop: 2 },
  action: { gap: spacing['2'] },
  hint: { fontFamily: fontFamily.body, fontSize: 13, lineHeight: 18, color: colors.textTertiary },
  notice: { fontFamily: fontFamily.bodyMedium, fontSize: 14, lineHeight: 20, color: colors.warning },
  error: { fontFamily: fontFamily.bodyMedium, fontSize: 14, lineHeight: 20, color: colors.danger },
  done: { fontFamily: fontFamily.bodyMedium, fontSize: 14, lineHeight: 20, color: colors.success },
  progressBlock: { gap: spacing['2'], paddingVertical: spacing['1'] },
  progressText: { fontFamily: fontFamily.bodySemiBold, fontSize: 14, color: colors.text },
  track: { height: 6, borderRadius: 3, backgroundColor: colors.surfaceRaised, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3, backgroundColor: colors.accent },
});
