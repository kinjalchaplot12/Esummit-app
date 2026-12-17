/**
 * What the user can hand in on an event page, and whether they can do it now
 * (mobile-api-v1.md §5.1 rounds, §5.3 uploads, §5.4 links). Pure: unit-tested.
 *
 * Two kinds of event:
 *   - With rounds (Genisys, Catalyst, …): `requiresSubmission` is always false and each
 *     round has its own `submissionKind` (FILE / LINK / NONE). The slot is the user's
 *     current round (`participation.track`): the first round that isn't SHORTLISTED.
 *   - Without rounds: `event.requiresSubmission` + `event.submissionOpen`, one file.
 * Who: in a team only the leader, and the team must be READY; a solo registration
 * hands in their own. The server checks all of this again.
 */

import { istParts } from '../events/model';
import { formatShortDate } from '../../lib/format';
import type { Participation } from '../../lib/schemas';

type TrackRound = NonNullable<Participation['track']>['rounds'][number];
export type Submission = NonNullable<TrackRound['submission']>;

export const DEFAULT_MAX_UPLOAD_BYTES = 25 * 1024 * 1024;
export const FILE_EXTENSIONS = ['.pptx', '.ppt', '.pdf'] as const;
export const FILE_MIME_TYPES = [
  'application/pdf',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
];

export type Blocked =
  | { reason: 'not-leader'; leaderName: string | null }
  | { reason: 'team-not-ready'; minTeamSize: number; members: number }
  | { reason: 'questions-required' }
  | { reason: 'closed' };

export interface SubmissionSlot {
  kind: 'FILE' | 'LINK';
  /** The round's name, or "Submission" for an event without rounds. */
  title: string;
  roundNumber: number | null;
  closesAt: string | null;
  instructions: string | null;
  latest: Submission | null;
  maxBytes: number;
  /** null = the user can hand in now. */
  blocked: Blocked | null;
}

/** Rounds to show: drop rounds already passed (SHORTLISTED and followed by another round). */
export function visibleRounds<R extends { state: string }>(rounds: R[]): R[] {
  return rounds.filter((r, i) => !(r.state === 'SHORTLISTED' && i < rounds.length - 1));
}

/** The user's current round: the first one that isn't SHORTLISTED (else the last). */
export function currentRound<R extends { state: string }>(rounds: R[]): R | null {
  return rounds.find((r) => r.state !== 'SHORTLISTED') ?? rounds[rounds.length - 1] ?? null;
}

export function submissionSlot(p: Participation): SubmissionSlot | null {
  if (!p.registered && !p.team) return null;
  const maxBytes = p.event.maxUploadBytes ?? DEFAULT_MAX_UPLOAD_BYTES;

  let slot: Omit<SubmissionSlot, 'blocked'> & { open: boolean };
  const rounds = p.track?.rounds ?? [];
  if (rounds.length > 0) {
    const r = currentRound(rounds);
    if (!r || r.submissionKind === 'NONE') return null;
    // Only while the round takes submissions (or one was handed in and can be replaced).
    if (r.state !== 'OPEN' && r.state !== 'SUBMITTED') return null;
    slot = {
      kind: r.submissionKind,
      title: r.name,
      roundNumber: r.number,
      closesAt: r.closesAt ?? null,
      instructions: r.instructions ?? null,
      latest: r.submission ?? null,
      maxBytes,
      open: r.canSubmit,
    };
  } else if (p.event.requiresSubmission) {
    const latest = p.submission ?? null;
    if (!p.event.submissionOpen && !latest) return null;
    slot = {
      kind: 'FILE',
      title: 'Submission',
      roundNumber: null,
      closesAt: p.event.submissionDeadline ?? null,
      instructions: null,
      latest,
      maxBytes,
      open: p.event.submissionOpen,
    };
  } else {
    return null;
  }

  const { open, ...rest } = slot;
  return { ...rest, blocked: blockedReason(p, open) };
}

function blockedReason(p: Participation, open: boolean): Blocked | null {
  const team = p.team;
  if (team) {
    if (!team.isLeader) {
      return { reason: 'not-leader', leaderName: team.members.find((m) => m.role === 'LEADER')?.name ?? null };
    }
    if (team.status !== 'READY') {
      return { reason: 'team-not-ready', minTeamSize: p.event.minTeamSize, members: team.members.length };
    }
  }
  if (!open) return { reason: 'closed' };
  if (p.questions && !p.questions.complete) return { reason: 'questions-required' };
  return null;
}

/** The message under the slot when the user can't hand in. */
export function blockedMessage(b: Blocked): string {
  switch (b.reason) {
    case 'not-leader':
      return b.leaderName
        ? `Only your team leader, ${b.leaderName}, can submit for the team.`
        : 'Only your team leader can submit for the team.';
    case 'team-not-ready': {
      const more = Math.max(0, b.minTeamSize - b.members);
      return more > 0
        ? `Your team needs ${more} more ${more === 1 ? 'member' : 'members'} before you can submit. Share your team code.`
        : 'Your team isn’t complete yet, so you can’t submit.';
    }
    case 'questions-required':
      return 'Answer the event questions before submitting.';
    case 'closed':
      return 'Submissions for this round are closed.';
  }
}

/** Null when the file can be uploaded, else the message to show. */
export function checkFile(name: string, sizeBytes: number | null | undefined, maxBytes: number): string | null {
  const lower = name.toLowerCase();
  if (!FILE_EXTENSIONS.some((ext) => lower.endsWith(ext))) return 'Choose a PowerPoint (.pptx, .ppt) or PDF file.';
  if (sizeBytes === 0) return 'This file is empty. Choose another one.';
  if (sizeBytes != null && sizeBytes > maxBytes) return `This file is too large. The limit is ${formatBytes(maxBytes)}.`;
  return null;
}

/** Only Google Drive / Docs links over https are accepted (§5.4). */
export function isDriveLink(url: string): boolean {
  const m = /^https:\/\/([^/?#]+)(?:[/?#]|$)/i.exec(url.trim());
  if (!m) return false;
  const host = m[1].toLowerCase();
  return host === 'drive.google.com' || host === 'docs.google.com';
}

export function formatBytes(n: number): string {
  if (n >= 1024 * 1024) return `${Math.round((n / (1024 * 1024)) * 10) / 10} MB`;
  if (n >= 1024) return `${Math.round(n / 1024)} KB`;
  return `${n} bytes`;
}

/** "21 Dec, 23:59 IST" (same as the rest of the event page). */
export function istDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const { date, time } = istParts(d);
  return `${formatShortDate(date)}, ${time} IST`;
}
