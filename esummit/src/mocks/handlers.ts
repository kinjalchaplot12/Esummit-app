/**
 * Mock Mobile API v1 — answers requests when ENV.USE_MOCK_API is true (and in
 * tests), so screens can be built without touching the real database.
 *
 * Shapes follow mobile-api-v1.md 1.11.0. Responses use the real envelope
 * (`{ success, data, meta }` / `{ success: false, error }`) and the real error
 * codes and messages, so the app's error handling is exercised too.
 *
 * State lives in memory and resets when the app reloads. All content here is
 * sample data for development only — the app never ships it.
 *
 * Handy test accounts (any password with upper, lower and a number works):
 *   unverified@test.dev  → EMAIL_NOT_VERIFIED on login
 *   fresh@test.dev       → signs in with onboarding NOT completed
 *   anything else        → signs in onboarded as a college student
 */

import type { ApiEvent, Profession } from '../lib/schemas';

// ─── Envelope helpers ─────────────────────────────────────────────────────────

interface MockResponse {
  status: number;
  json: unknown;
}

const DELAY_MS = process.env.JEST_WORKER_ID ? 0 : 300;
const meta = () => ({ timestamp: new Date().toISOString() });
const ok = (data: unknown, status = 200): MockResponse => ({ status, json: { success: true, data, meta: meta() } });
const fail = (status: number, code: string, message: string, details?: unknown): MockResponse => ({
  status,
  json: { success: false, error: { code, message, ...(details ? { details } : {}) }, meta: meta() },
});
const validation = (path: string, message: string) =>
  fail(400, 'VALIDATION_ERROR', message, { issues: [{ path, message }] });

// ─── Sample events ────────────────────────────────────────────────────────────

const ist = (date: string, time: string) => new Date(`${date}T${time}:00+05:30`).toISOString();

const base: Omit<ApiEvent, 'id' | 'title' | 'slug' | 'date' | 'endsAt'> = {
  description: '',
  dateTba: false,
  location: 'MNIT Jaipur',
  bannerImageUrl: null,
  cardImageUrl: null,
  registrationEnabled: true,
  registrationStatus: 'OPEN',
  registrationOpensAt: null,
  registrationClosesAt: null,
  capacity: null,
  registeredCount: 0,
  isRegistered: false,
  registrationOpen: true,
  registrationMode: 'INDIVIDUAL_ONLY',
  minTeamSize: 1,
  maxTeamSize: 1,
  requiresSubmission: false,
  submissionDeadline: null,
  eligibleProfessions: [],
  track: 'MAIN',
  category: null,
  speakerSessionType: null,
  feature: 'NONE',
  registersElsewhere: false,
};

const DESC =
  '# About\nSample event used in **mock mode** only.\n\n- Who: everyone\n- What: a placeholder session\n\nMore on [the website](https://esummit.ecellmnit.org.in).';

const EVENTS: ApiEvent[] = [
  {
    ...base,
    id: 'mock-evt-1', slug: 'opening-ceremony', title: 'Opening Ceremony (sample)',
    date: ist('2027-01-16', '09:30'), endsAt: ist('2027-01-16', '10:30'),
    description: DESC, location: 'Main Auditorium', registrationOpen: false, registrationStatus: 'CLOSED',
    category: 'SPEAKER_SESSION', speakerSessionType: 'SPEAKER',
  },
  {
    ...base,
    id: 'mock-evt-2', slug: 'genisys', title: 'Genisys (sample)',
    date: ist('2027-01-16', '11:00'), endsAt: ist('2027-01-16', '17:00'),
    description: DESC, location: 'Lecture Theatre', registrationMode: 'TEAM_ONLY',
    minTeamSize: 2, maxTeamSize: 4, feature: 'GENISYS_TEAM_PASS', registeredCount: 42,
    category: 'FLAGSHIP',
  },
  {
    ...base,
    id: 'mock-evt-3', slug: 'founders-10', title: "Founders' 10 (sample)",
    date: ist('2027-01-16', '10:00'), endsAt: ist('2027-01-16', '13:00'),
    description: DESC, location: 'Seminar Hall', registrationMode: 'INDIVIDUAL_OR_TEAM',
    minTeamSize: 1, maxTeamSize: 3, feature: 'FOUNDERS10_STARTUP_DETAILS',
    category: 'FLAGSHIP',
  },
  {
    ...base,
    id: 'mock-evt-4', slug: 'bplan-workshop', title: 'Business Plan Workshop (sample)',
    date: ist('2027-01-16', '14:00'), endsAt: ist('2027-01-16', '16:00'),
    description: DESC, location: 'Room 101', capacity: 60, registeredCount: 46,
    category: 'FUN',
  },
  {
    ...base,
    id: 'mock-evt-5', slug: 'influencer-summit', title: 'Influencer Summit (sample)',
    date: ist('2027-01-17', '11:00'), endsAt: ist('2027-01-17', '13:00'),
    description: DESC, location: 'Open Air Theatre', feature: 'INFLUENCER_SUMMIT',
  },
  {
    ...base,
    id: 'mock-evt-6', slug: 'school-pitch', title: 'School Pitch Contest (sample)',
    date: ist('2027-01-17', '10:00'), endsAt: ist('2027-01-17', '12:00'),
    description: DESC, track: 'SCHOOLS', registrationMode: 'TEAM_ONLY', maxTeamSize: 4,
    eligibleProfessions: ['SCHOOL_STUDENT'],
  },
  {
    ...base,
    id: 'mock-evt-7', slug: 'startup-expo', title: 'Startup Expo (sample)',
    date: '2099-12-31T00:00:00.000Z', endsAt: null, dateTba: true,
    description: DESC, registrationOpen: false, registrationStatus: 'NOT_STARTED',
  },
];

// ─── In-memory state ──────────────────────────────────────────────────────────

interface MockUser {
  id: string;
  name: string;
  email: string;
  emailVerified: string | null;
  firstName: string | null;
  lastName: string | null;
  phoneNumber: string | null;
  country: string | null;
  pincode: string | null;
  profession: Profession | null;
  instituteName: string | null;
  referralCode: string | null;
  profilePhotoUrl: string | null;
  onboardingCompleted: boolean;
}

interface MockTeam {
  id: string;
  slug: string;
  name: string;
  joinCode: string;
  leaderId: string;
  memberIds: string[];
}

const users = new Map<string, MockUser>(); // by email
const sessions = new Map<string, string>(); // access token → email
const refreshTokens = new Map<string, string>(); // refresh token → email
const soloRegistrations = new Set<string>(); // `${userId}|${slug}`
const teams = new Map<string, MockTeam>(); // by id
const entryAnswers = new Map<string, Record<string, { text: string | null; options: string[] }>>();
let counter = 0;
const nextId = (prefix: string) => `${prefix}-${++counter}`;

/** Resets all mock state (tests). */
export function resetMockState(): void {
  users.clear();
  sessions.clear();
  refreshTokens.clear();
  soloRegistrations.clear();
  teams.clear();
  entryAnswers.clear();
}

function makeUser(email: string, name: string, onboarded: boolean): MockUser {
  return {
    id: nextId('mock-user'),
    name,
    email,
    emailVerified: new Date().toISOString(),
    firstName: onboarded ? name.split(' ')[0] : null,
    lastName: onboarded ? name.split(' ').slice(1).join(' ') || 'User' : null,
    phoneNumber: onboarded ? '+91 90000 00000' : null,
    country: onboarded ? 'India' : null,
    pincode: onboarded ? '302017' : null,
    profession: onboarded ? 'COLLEGE_STUDENT' : null,
    instituteName: onboarded ? 'Sample Institute' : null,
    referralCode: null,
    profilePhotoUrl: null,
    onboardingCompleted: onboarded,
  };
}

function ensureUser(email: string): MockUser {
  const key = email.trim().toLowerCase();
  let u = users.get(key);
  if (!u) {
    u = makeUser(key, key.split('@')[0] || 'Test User', key !== 'fresh@test.dev');
    users.set(key, u);
  }
  return u;
}

function startSession(u: MockUser) {
  const accessToken = nextId('mock-access');
  const refreshToken = `rf_${nextId('mock-refresh')}`;
  sessions.set(accessToken, u.email);
  refreshTokens.set(refreshToken, u.email);
  return {
    user: {
      id: u.id, name: u.name, email: u.email, profilePhotoUrl: u.profilePhotoUrl, role: 'STUDENT',
      onboardingCompleted: u.onboardingCompleted,
    },
    tokens: { accessToken, expiresIn: 900, tokenType: 'Bearer', refreshToken },
  };
}

const profile = (u: MockUser) => ({
  ...u, role: 'STUDENT', hasPassword: true, hasGoogle: false, hasApple: false,
});

const teamOf = (userId: string, slug: string) =>
  [...teams.values()].find((t) => t.slug === slug && t.memberIds.includes(userId));

const isRegistered = (userId: string, slug: string) =>
  soloRegistrations.has(`${userId}|${slug}`) || !!teamOf(userId, slug);

const countFor = (e: ApiEvent) =>
  e.registeredCount +
  [...soloRegistrations].filter((k) => k.endsWith(`|${e.slug}`)).length +
  [...teams.values()].filter((t) => t.slug === e.slug).reduce((n, t) => n + t.memberIds.length, 0);

const eventView = (e: ApiEvent, u: MockUser | null): ApiEvent => ({
  ...e,
  registeredCount: countFor(e),
  isRegistered: u ? isRegistered(u.id, e.slug) : false,
});

function teamView(t: MockTeam, u: MockUser, e: ApiEvent) {
  const all = [...users.values()];
  return {
    id: t.id,
    name: t.name,
    joinCode: t.joinCode,
    status: t.memberIds.length >= e.minTeamSize ? 'READY' : 'FORMING',
    isLeader: t.leaderId === u.id,
    members: t.memberIds.map((id) => {
      const m = all.find((x) => x.id === id);
      return {
        userId: id, name: m?.name ?? 'Member', email: m?.email ?? '', school: m?.instituteName ?? null,
        role: id === t.leaderId ? 'LEADER' : 'MEMBER', joinedAt: new Date().toISOString(),
      };
    }),
    latestSubmission: null,
  };
}

function participation(e: ApiEvent, u: MockUser | null) {
  const eligible =
    !u || !u.onboardingCompleted
      ? null
      : e.eligibleProfessions.length === 0 || (!!u.profession && e.eligibleProfessions.includes(u.profession));
  const team = u ? teamOf(u.id, e.slug) : undefined;
  const registered = u ? isRegistered(u.id, e.slug) : false;
  const answerKey = team?.id ?? (u ? `${u.id}|${e.slug}` : '');
  const savedAnswers = entryAnswers.get(answerKey) ?? {};
  const questions = e.feature === 'FOUNDERS10_STARTUP_DETAILS' && registered ? {
    items: [
      { id: 'mock-q1', prompt: 'Describe your startup', kind: 'TEXT', options: [], required: true },
      { id: 'mock-q2', prompt: 'What stage is your startup?', kind: 'SINGLE_CHOICE', options: ['Idea', 'Operating'], required: true },
      { id: 'mock-q3', prompt: 'Which areas apply?', kind: 'MULTI_CHOICE', options: ['Product', 'Service'], required: false },
    ].map((q) => ({ ...q, answer: savedAnswers[q.id] ?? null })),
    complete: !!savedAnswers['mock-q1']?.text?.trim() && !!savedAnswers['mock-q2']?.options.length,
    canAnswer: !team || team.leaderId === u?.id,
  } : null;
  return {
    signedIn: !!u,
    onboardingCompleted: u ? u.onboardingCompleted : null,
    eligible,
    registered,
    questions,
    event: {
      slug: e.slug, title: e.title, registrationOpen: e.registrationOpen, registrationMode: e.registrationMode,
      minTeamSize: e.minTeamSize, maxTeamSize: e.maxTeamSize, requiresSubmission: e.requiresSubmission,
      submissionDeadline: e.submissionDeadline, submissionOpen: false, maxUploadBytes: 26214400,
      asksStartupDetails: e.feature === 'FOUNDERS10_STARTUP_DETAILS',
      rounds:
        e.feature === 'GENISYS_TEAM_PASS'
          ? [
              { number: 1, name: 'Idea deck', submissionKind: 'FILE', isOnCampus: false },
              { number: 2, name: 'Finale', submissionKind: 'NONE', isOnCampus: true },
            ]
          : [],
    },
    team: team && u ? teamView(team, u, e) : null,
    teamsLocked: false,
    submission: null,
    startup: null,
    track:
      u && e.feature === 'GENISYS_TEAM_PASS' && isRegistered(u.id, e.slug)
        ? {
            phase: { number: 1, name: 'Phase 1' },
            phaseConfirmed: true,
            rounds: [
              { number: 1, name: 'Idea deck', submissionKind: 'FILE', isOnCampus: false, state: 'UPCOMING',
                canSubmit: false, instructions: null, opensAt: null, closesAt: null, submission: null },
              { number: 2, name: 'Finale', submissionKind: 'NONE', isOnCampus: true, state: 'LOCKED',
                canSubmit: false, instructions: null, opensAt: null, closesAt: null, submission: null },
            ],
          }
        : null,
    influencerSummit: e.feature === 'INFLUENCER_SUMMIT' ? { status: 'NONE' } : null,
  };
}

/** Shared checks for register / create team / join (§3.4, §5.2). */
function canEnter(e: ApiEvent, u: MockUser): MockResponse | null {
  if (!u.onboardingCompleted) return fail(403, 'ONBOARDING_REQUIRED', 'Please complete your profile first.');
  if (!e.registrationOpen) return fail(409, 'REGISTRATION_CLOSED', 'Registration for this event is closed.');
  if (e.eligibleProfessions.length && (!u.profession || !e.eligibleProfessions.includes(u.profession)))
    return fail(403, 'NOT_ELIGIBLE', 'This event is only for school students.');
  if (isRegistered(u.id, e.slug)) return fail(409, 'ALREADY_REGISTERED', 'You are already registered for this event.');
  if (e.capacity !== null && e.capacity !== undefined && countFor(e) >= e.capacity)
    return fail(409, 'EVENT_FULL', 'This event is full.');
  return null;
}

function checkStartup(e: ApiEvent, body: { startup?: { cin?: string } } | undefined): MockResponse | null {
  if (e.feature !== 'FOUNDERS10_STARTUP_DETAILS') return null;
  if (!body?.startup) return fail(400, 'STARTUP_DETAILS_REQUIRED', "Founders' 10 needs your startup's details.");
  if (!/^[LU][0-9]{5}[A-Z]{2}[0-9]{4}PTC[0-9]{6}$/.test(body.startup.cin ?? ''))
    return validation('startup.cin', 'Enter the 21-character CIN of a private limited company.');
  return null;
}

// ─── Router ───────────────────────────────────────────────────────────────────

const STRONG = (p: string) => p.length >= 8 && /[a-z]/.test(p) && /[A-Z]/.test(p) && /[0-9]/.test(p);
const JOIN_CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

function route(method: string, path: string, body: Record<string, unknown> | undefined, token: string | null): MockResponse {
  const [pathname, query = ''] = path.split('?');
  const params = new URLSearchParams(query);
  const me = token ? users.get(sessions.get(token) ?? '') ?? null : null;
  if (token && !me) return fail(401, 'INVALID_TOKEN', 'Your session has ended. Please sign in again.');
  const needMe = () => (me ? null : fail(401, 'UNAUTHORIZED', 'Please sign in.'));
  const key = `${method} ${pathname}`;

  if (key === 'PUT /users/me/photo') {
    if (!me) return needMe()!;
    me.profilePhotoUrl = `data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9jtVQAAAAASUVORK5CYII=#${nextId('mock-photo')}`;
    return ok({ profilePhotoUrl: me.profilePhotoUrl });
  }
  if (key === 'DELETE /users/me/photo') {
    if (!me) return needMe()!;
    me.profilePhotoUrl = null;
    return ok({ profilePhotoUrl: null });
  }

  // §2 Auth
  if (key === 'POST /auth/login') {
    const email = String(body?.email ?? '').trim().toLowerCase();
    if (!email || !body?.password) return validation('password', 'Enter your email and password.');
    if (email === 'unverified@test.dev')
      return fail(403, 'EMAIL_NOT_VERIFIED', 'Please verify your email before logging in. Check your inbox for the link.');
    return ok(startSession(ensureUser(email)));
  }
  if (key === 'POST /auth/register') {
    const email = String(body?.email ?? '').trim().toLowerCase();
    const password = String(body?.password ?? '');
    if (String(body?.name ?? '').trim().length < 2) return validation('name', 'Enter your full name.');
    if (!/^\S+@\S+\.\S+$/.test(email)) return validation('email', 'Enter a valid email address.');
    if (!STRONG(password))
      return validation('password', 'Password must be at least 8 characters with an uppercase letter, a lowercase letter and a number.');
    if (password !== body?.confirmPassword) return validation('confirmPassword', 'Passwords do not match');
    if (users.has(email))
      return fail(409, 'EMAIL_IN_USE', 'An account with this email already exists. Please sign in or use password reset.');
    users.set(email, { ...makeUser(email, String(body?.name).trim(), false), emailVerified: null });
    return ok({ email, message: 'Account created successfully. Please check your email to verify your account before logging in.' }, 201);
  }
  if (key === 'POST /auth/resend-verification')
    return ok({ message: 'If an unverified account with this email exists, a new verification link has been sent to your inbox.' });
  if (key === 'POST /auth/forgot-password')
    return ok({ message: 'If an account with that email exists, a password reset link has been sent to your inbox.' });
  if (key === 'POST /auth/google') return ok(startSession(ensureUser('google.user@test.dev')));
  if (key === 'POST /auth/token/refresh') {
    const email = refreshTokens.get(String(body?.refreshToken ?? ''));
    if (!email) return fail(401, 'INVALID_TOKEN', 'Your session has ended. Please sign in again.');
    refreshTokens.delete(String(body?.refreshToken));
    return ok(startSession(users.get(email)!).tokens);
  }
  if (key === 'POST /auth/logout') {
    if (token) sessions.delete(token);
    return ok({ message: 'Successfully logged out. Session invalidated.' });
  }

  // §4 Profile & onboarding
  if (key === 'GET /users/me') return needMe() ?? ok(profile(me!));
  if (key === 'GET /users/me/onboarding') {
    if (!me) return needMe()!;
    return ok({
      profile: profile(me),
      form: {
        professions: [
          { value: 'COLLEGE_STUDENT', label: 'College Student', instituteLabel: 'College / Institute Name' },
          { value: 'SCHOOL_STUDENT', label: 'School Student', instituteLabel: 'School Name' },
          { value: 'PROFESSIONAL', label: 'Professional', instituteLabel: 'Company / Organization Name' },
          { value: 'ENTREPRENEUR', label: 'Entrepreneur', instituteLabel: 'Startup / Company Name' },
          { value: 'OTHER', label: 'Other', instituteLabel: 'Organization / Institute Name' },
        ],
        guardianConsentText:
          'I confirm that I have permission from my parent/guardian or teacher to register for E-Summit ’27 and to share these details.',
      },
    });
  }
  if (key === 'POST /users/me/onboarding') {
    if (!me) return needMe()!;
    const b = body ?? {};
    if (!String(b.firstName ?? '').trim()) return validation('firstName', 'Enter your first name.');
    if (!/^[+0-9\s\-()]{7,20}$/.test(String(b.phoneNumber ?? '')))
      return validation('phoneNumber', 'Contact number contains invalid characters');
    if (b.profession === 'SCHOOL_STUDENT' && b.guardianConsent !== true)
      return validation('guardianConsent', 'Please confirm you have permission to register.');
    if (b.referralCode && String(b.referralCode).toUpperCase() !== 'TEST27')
      return validation('referralCode', "That referral code doesn't exist. Check it, or leave the box empty.");
    Object.assign(me, {
      firstName: b.firstName, lastName: b.lastName, phoneNumber: b.phoneNumber, country: b.country,
      pincode: b.pincode, profession: b.profession, instituteName: b.instituteName,
      referralCode: me.referralCode ?? (b.referralCode ? String(b.referralCode).toUpperCase() : null),
      name: `${b.firstName} ${b.lastName}`.trim(), onboardingCompleted: true,
    });
    return ok({ profile: profile(me) });
  }

  // §18 Entry QR and scanner. Mock mode only: a 1×1 placeholder image stands in for the
  // website's QR, and nobody may scan (the real QR and scanner need the real server).
  if (key === 'GET /users/me/entry-qr') {
    if (!me) return needMe()!;
    return ok({
      text: 'ESUMMIT27:MOCK',
      png: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=',
    });
  }
  if (key === 'GET /scanner/access') return needMe() ?? ok({ canScan: false, modes: [] });
  if (key === 'GET /users/me/notifications') return needMe() ?? ok({ notifications: [], unreadCount: 0 });
  if (key === 'POST /users/me/notifications/read') return needMe() ?? ok({ marked: 0 });
  // Requested app-only table; the mock has no contacts ("Contacts coming soon").
  if (key === 'GET /emergency-contacts') return ok({ contacts: [] });
  // §4.4 Delete account (mock: nothing is really deleted; the session ends)
  if (key === 'GET /users/me/delete') {
    return (
      needMe() ??
      ok({
        canDelete: true,
        blockers: [],
        keepsLogin: false,
        registrations: 0,
        teams: [],
        filesDeleted: 0,
        isAmbassador: false,
        isInfluencer: false,
        influencerVotes: 0,
        needsPassword: true,
        hasApple: false,
      })
    );
  }
  if (key === 'POST /users/me/delete') {
    const denied = needMe();
    if (denied) return denied;
    if (body?.confirm !== 'DELETE') return validation('confirm', 'Type DELETE to confirm.');
    if (!body?.password) return fail(400, 'WRONG_PASSWORD', 'Wrong password.');
    for (const [t, id] of sessions) if (id === me!.id) sessions.delete(t);
    return ok({ deleted: true, loginDeleted: true, message: 'Your account has been deleted.' });
  }

  // §3 Events
  if (key === 'GET /events') {
    const track = params.get('track');
    const list = EVENTS.filter(
      (e) => !track || e.track === 'BOTH' || e.track === (track === 'schools' ? 'SCHOOLS' : 'MAIN'),
    ).map((e) => eventView(e, me));
    const limit = Number(params.get('limit') ?? 20);
    const page = Number(params.get('page') ?? 1);
    const slice = list.slice((page - 1) * limit, page * limit);
    const totalPages = Math.max(1, Math.ceil(list.length / limit));
    return ok({
      events: slice,
      pagination: { page, limit, totalItems: list.length, totalPages, hasNextPage: page < totalPages },
    });
  }

  const m = pathname.match(/^\/events\/([^/]+)(\/.*)?$/);
  if (m) {
    const e = EVENTS.find((x) => x.slug === decodeURIComponent(m[1]));
    if (!e) return fail(404, 'NOT_FOUND', 'Event not found.');
    const sub = `${method} ${m[2] ?? ''}`;

    if (sub === 'GET ') {
      return ok({
        ...eventView(e, me),
        documents: [
          { id: 'doc-1', title: 'Rulebook (sample)', fileName: 'rules.pdf', sizeBytes: 245760,
            url: 'https://esummit.ecellmnit.org.in' },
        ],
      });
    }
    if (sub === 'GET /participation') return ok(participation(e, me));

    if (!me) return needMe()!;

    if (sub === 'PUT /answers') {
      if (e.feature !== 'FOUNDERS10_STARTUP_DETAILS' || !isRegistered(me.id, e.slug))
        return fail(403, 'NOT_REGISTERED', 'Register before answering questions.');
      const team = teamOf(me.id, e.slug);
      if (team && team.leaderId !== me.id) return fail(403, 'NOT_TEAM_LEADER', 'Only your team leader can save answers.');
      const answers = body?.answers;
      if (!Array.isArray(answers)) return validation('answers', 'Send your answers.');
      const next: Record<string, { text: string | null; options: string[] }> = {};
      for (const raw of answers) {
        const answer = raw as { questionId?: string; text?: string; options?: string[] };
        if (!['mock-q1', 'mock-q2', 'mock-q3'].includes(answer.questionId ?? '')) return validation('answers', 'Questions have changed. Reload and try again.');
        next[answer.questionId!] = { text: answer.text ?? null, options: answer.options ?? [] };
      }
      if (!next['mock-q1']?.text?.trim() || next['mock-q1'].text.length > 2000 || next['mock-q2']?.options.length !== 1 ||
          !['Idea', 'Operating'].includes(next['mock-q2'].options[0])) return validation('answers', 'Answer all required questions.');
      if (next['mock-q3']?.options.some((option) => !['Product', 'Service'].includes(option))) return validation('answers', 'Choose a valid option.');
      entryAnswers.set(team?.id ?? `${me.id}|${e.slug}`, next);
      return ok({ questions: participation(e, me).questions });
    }

    if (sub === 'POST /register') {
      const blocked = canEnter(e, me) ?? checkStartup(e, body as { startup?: { cin?: string } });
      if (blocked) return blocked;
      if (e.feature === 'INFLUENCER_SUMMIT' && !body?.influencer)
        return fail(400, 'INFLUENCER_DETAILS_REQUIRED', 'Fill in the creator application to apply.');
      if (e.registrationMode === 'TEAM_ONLY')
        return fail(409, 'TEAM_REGISTRATION_REQUIRED', 'This event is for teams. Create a team or join one with a code.');
      soloRegistrations.add(`${me.id}|${e.slug}`);
      return ok({
        registration: { id: nextId('mock-reg'), eventId: e.id, userId: me.id, registeredAt: new Date().toISOString() },
        event: { title: e.title, slug: e.slug },
      }, 201);
    }
    if (sub === 'DELETE /register') {
      if (teamOf(me.id, e.slug)) return fail(403, 'TEAM_LOCKED', 'You registered through a team. Leave the team instead.');
      if (!soloRegistrations.delete(`${me.id}|${e.slug}`)) return fail(404, 'NOT_FOUND', 'You are not registered for this event.');
      return ok({ cancelled: true });
    }
    if (sub === 'POST /teams') {
      if (e.registrationMode === 'INDIVIDUAL_ONLY') return fail(400, 'INDIVIDUAL_ONLY', "This event doesn't accept teams.");
      const blocked = canEnter(e, me) ?? checkStartup(e, body as { startup?: { cin?: string } });
      if (blocked) return blocked;
      const name = String(body?.name ?? '').trim();
      if (name.length < 2 || name.length > 50) return validation('name', 'Team name must be 2–50 characters.');
      if ([...teams.values()].some((t) => t.slug === e.slug && t.name.toLowerCase() === name.toLowerCase()))
        return fail(409, 'TEAM_NAME_TAKEN', 'That team name is taken for this event. Try another.');
      const joinCode = Array.from({ length: 6 }, (_, i) => JOIN_CODE_CHARS[(counter * 7 + i * 13) % JOIN_CODE_CHARS.length]).join('');
      const t: MockTeam = { id: nextId('mock-team'), slug: e.slug, name, joinCode, leaderId: me.id, memberIds: [me.id] };
      teams.set(t.id, t);
      return ok({ team: { name, joinCode } }, 201);
    }
    if (sub === 'POST /teams/join') {
      const code = String(body?.joinCode ?? '').trim().toUpperCase();
      const t = [...teams.values()].find((x) => x.slug === e.slug && x.joinCode === code);
      if (!t) return fail(404, 'TEAM_NOT_FOUND', 'No team with that code for this event.');
      const blocked = canEnter(e, me);
      if (blocked) return blocked;
      if (t.memberIds.length >= e.maxTeamSize)
        return fail(409, 'TEAM_FULL', `This team is already full (${e.maxTeamSize} members).`);
      t.memberIds.push(me.id);
      return ok({ team: { name: t.name } });
    }
    if (sub === 'POST /teams/leave') {
      const t = teamOf(me.id, e.slug);
      if (!t) return fail(404, 'NOT_IN_TEAM', "You're not in a team for this event.");
      if (t.leaderId === me.id && t.memberIds.length > 1)
        return fail(409, 'LEADER_HAS_MEMBERS', 'Remove your team members before leaving the team.');
      t.memberIds = t.memberIds.filter((id) => id !== me.id);
      const disbanded = t.memberIds.length === 0;
      if (disbanded) teams.delete(t.id);
      return ok({ disbanded });
    }
    if (sub === 'POST /teams/remove-member') {
      const t = teamOf(me.id, e.slug);
      if (!t || t.leaderId !== me.id) return fail(403, 'NOT_TEAM_LEADER', 'Only the team leader can do this.');
      const userId = String(body?.userId ?? '');
      if (!t.memberIds.includes(userId) || userId === me.id) return fail(404, 'NOT_FOUND', 'Member not found.');
      t.memberIds = t.memberIds.filter((id) => id !== userId);
      return ok({ removed: true });
    }
  }

  // §12.6 / §16.2 — what Home reads
  // §12.5 Pass catalog: empty, like the website before passes are added.
  if (key === 'GET /passes') {
    return ok({ passes: [], checkoutEnabled: false, buyUrl: 'https://esummit.ecellmnit.org.in/passes' });
  }

  if (key === 'GET /users/me/passes')
    return needMe() ?? ok({ passes: [], hasActivePass: false, buyUrl: 'https://esummit.ecellmnit.org.in/passes' });
  if (key === 'GET /influencers/categories') {
    return ok({
      program: {
        applicationsOpen: true, voting: 'OPEN', votingOpensAt: null, votingClosesAt: null, resultsPublished: false,
        event: null, voteUrl: 'https://esummit.ecellmnit.org.in/vote', applyUrl: null,
        tagline: 'Vote for your favourite creators (sample).', rules: [],
      },
      me: { signedIn: !!me, canVote: !!me, block: me ? null : 'SIGN_IN', blockMessage: null, votedCount: 0, categoryCount: 1 },
      categories: [{ id: 'cat-1', slug: 'tech', name: 'Tech (sample)', description: null, url: '', influencerCount: 2, preview: [], myVote: null, results: null }],
    });
  }

  // §6.1 / §6.6 / §6.2 content lists (samples)
  if (key === 'GET /speakers') {
    return ok({ speakers: [
      { id: 'sp-1', name: 'Sample Speaker', designation: 'Founder & CEO', organization: 'Sample Labs', talkTitle: null, bio: null, photoUrl: null, linkedinUrl: null, track: 'MAIN', isPast: false },
      { id: 'sp-2', name: 'Past Speaker', designation: 'Director', organization: 'Sample Co', talkTitle: null, bio: null, photoUrl: null, linkedinUrl: null, track: 'MAIN', isPast: true },
    ] });
  }
  if (key === 'GET /investors') {
    return ok({ investors: [
      { id: 'inv-1', name: 'Sample Investor', designation: 'Partner', organization: 'Seed Fund', bio: null, photoUrl: null, linkedinUrl: null, track: 'MAIN', isPast: true },
    ] });
  }
  if (key === 'GET /sponsors') {
    return ok({ sponsors: [
      { id: 'spn-1', name: 'Sample Sponsor', tier: 'Gold', logoUrl: null, websiteUrl: null, track: 'MAIN', isPast: false },
      { id: 'spn-2', name: 'Past Partner', tier: null, logoUrl: null, websiteUrl: null, track: 'MAIN', isPast: true },
    ] });
  }

  // §6.5 Campus locations
  if (key === 'GET /locations') {
    return ok({
      locations: [
        { id: 'loc_vltc', name: 'VLTC (sample)', category: 'VENUE', description: null, latitude: 26.862974, longitude: 75.81444, imageUrl: null, displayOrder: 0 },
      ],
    });
  }

  return fail(404, 'NOT_FOUND', `Mock API has no handler for ${method} ${pathname}`);
}

/** Entry point used by src/api/client.ts in mock mode. */
export async function mockRequest(
  method: string,
  path: string,
  body: unknown,
  token: string | null,
): Promise<MockResponse> {
  await new Promise((r) => setTimeout(r, DELAY_MS));
  return route(method, path, body as Record<string, unknown> | undefined, token);
}
