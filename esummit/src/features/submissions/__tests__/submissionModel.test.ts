import { ParticipationSchema } from '../../../lib/schemas';
import {
  blockedMessage,
  checkFile,
  isDriveLink,
  submissionSlot,
  visibleRounds,
} from '../submissionModel';

const MB = 1024 * 1024;

/** Genisys on the testing server: team event, round 1 PPT (FILE), round 2 on campus. */
function genisys(over: { team?: object | null; registered?: boolean; rounds?: object[]; questions?: object | null } = {}) {
  return ParticipationSchema.parse({
    signedIn: true,
    onboardingCompleted: true,
    eligible: true,
    registered: over.registered ?? true,
    questions: over.questions ?? null,
    event: {
      slug: 'esummit27-genisys',
      title: 'Genisys',
      registrationOpen: true,
      registrationMode: 'TEAM_ONLY',
      minTeamSize: 2,
      maxTeamSize: 5,
      requiresSubmission: false,
      submissionOpen: true,
      maxUploadBytes: 25 * MB,
      rounds: [],
    },
    team:
      over.team === undefined
        ? {
            id: 't1',
            name: 'Rocket',
            status: 'READY',
            isLeader: true,
            members: [
              { userId: 'u1', name: 'Asha', role: 'LEADER' },
              { userId: 'u2', name: 'Ravi', role: 'MEMBER' },
            ],
          }
        : over.team,
    track: {
      rounds: over.rounds ?? [
        {
          number: 1,
          name: 'PPT submission',
          submissionKind: 'FILE',
          state: 'OPEN',
          canSubmit: true,
          instructions: 'Max 10 slides',
          opensAt: '2026-12-10T18:30:00.000Z',
          closesAt: '2026-12-21T18:29:00.000Z',
          submission: null,
        },
        { number: 2, name: 'Offline Round', submissionKind: 'NONE', isOnCampus: true, state: 'LOCKED' },
      ],
    },
  });
}

describe('submissionSlot', () => {
  it('blocks an otherwise open submission until required questions are complete', () => {
    const questions = { items: [{ id: 'q1', prompt: 'Describe your startup', kind: 'TEXT', options: [], required: true, answer: null }], complete: false, canAnswer: true };
    expect(submissionSlot(genisys({ questions }))?.blocked).toEqual({ reason: 'questions-required' });
    expect(submissionSlot(genisys({ questions: { ...questions, complete: true } }))?.blocked).toBeNull();
  });
  it('shows the open PPT round of an event with rounds (requiresSubmission is false there)', () => {
    const slot = submissionSlot(genisys());
    expect(slot).toMatchObject({
      kind: 'FILE',
      title: 'PPT submission',
      roundNumber: 1,
      closesAt: '2026-12-21T18:29:00.000Z',
      instructions: 'Max 10 slides',
      maxBytes: 25 * MB,
      blocked: null,
    });
  });

  it('only the leader of a READY team can submit', () => {
    const member = genisys({
      team: {
        id: 't1',
        name: 'Rocket',
        status: 'READY',
        isLeader: false,
        members: [
          { userId: 'u1', name: 'Asha', role: 'LEADER' },
          { userId: 'u2', name: 'Ravi', role: 'MEMBER' },
        ],
      },
    });
    const slot = submissionSlot(member)!;
    expect(slot.blocked).toEqual({ reason: 'not-leader', leaderName: 'Asha' });
    expect(blockedMessage(slot.blocked!)).toBe('Only your team leader, Asha, can submit for the team.');

    const alone = genisys({
      team: { id: 't1', name: 'Rocket', status: 'FORMING', isLeader: true, members: [{ userId: 'u1', name: 'Asha', role: 'LEADER' }] },
    });
    const b = submissionSlot(alone)!.blocked!;
    expect(b).toEqual({ reason: 'team-not-ready', minTeamSize: 2, members: 1 });
    expect(blockedMessage(b)).toBe('Your team needs 1 more member before you can submit. Share your team code.');
  });

  it('lets a submitted file be replaced while the round is open', () => {
    const slot = submissionSlot(
      genisys({
        rounds: [
          {
            number: 1,
            name: 'PPT submission',
            submissionKind: 'FILE',
            state: 'SUBMITTED',
            canSubmit: true,
            submission: { version: 2, fileName: 'pitch.pptx', fileSizeBytes: MB, submittedAt: '2026-12-12T10:00:00.000Z' },
          },
        ],
      }),
    )!;
    expect(slot.latest).toMatchObject({ version: 2, fileName: 'pitch.pptx' });
    expect(slot.blocked).toBeNull();
  });

  it('moves to the next round after a shortlist, and hides NONE / not-yet-open rounds', () => {
    const linkRound = submissionSlot(
      genisys({
        rounds: [
          { number: 1, name: 'Video pitch', submissionKind: 'LINK', state: 'SHORTLISTED' },
          { number: 2, name: 'Business plan', submissionKind: 'LINK', state: 'OPEN', canSubmit: true },
        ],
      }),
    )!;
    expect(linkRound).toMatchObject({ kind: 'LINK', title: 'Business plan', roundNumber: 2 });

    expect(
      submissionSlot(genisys({ rounds: [{ number: 1, name: 'Finale', submissionKind: 'NONE', state: 'OPEN' }] })),
    ).toBeNull();
    expect(
      submissionSlot(genisys({ rounds: [{ number: 1, name: 'PPT', submissionKind: 'FILE', state: 'UPCOMING' }] })),
    ).toBeNull();
  });

  it('nothing before registering', () => {
    expect(submissionSlot(genisys({ registered: false, team: null }))).toBeNull();
  });

  it('events without rounds use requiresSubmission + submissionOpen', () => {
    const p = ParticipationSchema.parse({
      registered: true,
      event: {
        slug: 'esummit27-startup-expo',
        title: 'Startup Expo',
        registrationMode: 'INDIVIDUAL_ONLY',
        requiresSubmission: true,
        submissionOpen: false,
        submissionDeadline: '2026-12-30T18:29:00.000Z',
      },
      submission: { version: 1, fileName: 'deck.pdf', fileSizeBytes: 1000, submittedAt: '2026-12-12T10:00:00.000Z' },
    });
    expect(submissionSlot(p)).toMatchObject({
      kind: 'FILE',
      title: 'Submission',
      roundNumber: null,
      latest: { fileName: 'deck.pdf' },
      blocked: { reason: 'closed' },
    });
  });
});

describe('visibleRounds', () => {
  it('leaves out rounds already passed, keeps a shortlisted last round', () => {
    const r = (number: number, state: string) => ({ number, state });
    expect(visibleRounds([r(1, 'SHORTLISTED'), r(2, 'OPEN'), r(3, 'LOCKED')]).map((x) => x.number)).toEqual([2, 3]);
    expect(visibleRounds([r(1, 'SHORTLISTED'), r(2, 'SHORTLISTED')]).map((x) => x.number)).toEqual([2]);
  });
});

describe('checkFile / isDriveLink', () => {
  it('accepts PPT, PPTX and PDF up to the limit', () => {
    expect(checkFile('Pitch.PPTX', MB, 25 * MB)).toBeNull();
    expect(checkFile('deck.pdf', null, 25 * MB)).toBeNull();
    expect(checkFile('deck.docx', MB, 25 * MB)).toBe('Choose a PowerPoint (.pptx, .ppt) or PDF file.');
    expect(checkFile('deck.pdf', 26 * MB, 25 * MB)).toBe('This file is too large. The limit is 25 MB.');
  });
  it('accepts only Google Drive / Docs links', () => {
    expect(isDriveLink('https://drive.google.com/file/d/1AbC/view')).toBe(true);
    expect(isDriveLink(' https://docs.google.com/presentation/d/1 ')).toBe(true);
    expect(isDriveLink('http://drive.google.com/file/d/1')).toBe(false);
    expect(isDriveLink('https://drive.google.com.evil.com/x')).toBe(false);
    expect(isDriveLink('https://youtube.com/watch?v=1')).toBe(false);
  });
});
