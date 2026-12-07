/**
 * API client against the mock server (src/mocks/handlers.ts) — never the real one.
 * Covers sign-in, profile completion, and the whole event-registration journey:
 * register / cancel, eligibility, Founders' 10 startup details, and teams.
 */

import { api, onUnauthorized } from '../client';
import { AppApiError, fieldErrors } from '../../lib/errors';
import { clearTokens, getAccessToken, saveTokens } from '../../lib/secureStorage';
import { resetMockState } from '../../mocks/handlers';

const PASSWORD = 'Secret123';

async function signIn(email: string) {
  const { tokens, user } = await api.login({ email, password: PASSWORD });
  await saveTokens({ accessToken: tokens.accessToken, refreshToken: tokens.refreshToken });
  return user;
}

async function codeOf(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
  } catch (err) {
    if (err instanceof AppApiError) return err.code;
    throw err;
  }
  throw new Error('Expected the call to fail');
}

beforeEach(async () => {
  resetMockState();
  await clearTokens();
});

describe('sign-in (§2)', () => {
  it('logs in and loads the full profile', async () => {
    const user = await signIn('aarav@test.dev');
    expect(user.onboardingCompleted).toBe(true);
    const me = await api.getMe();
    expect(me.email).toBe('aarav@test.dev');
    expect(me.profession).toBe('COLLEGE_STUDENT');
  });

  it('reports an unverified email with its own code', async () => {
    expect(await codeOf(api.login({ email: 'unverified@test.dev', password: PASSWORD }))).toBe('EMAIL_NOT_VERIFIED');
  });

  it('creates an account without signing in, and rejects a duplicate', async () => {
    const body = { name: 'New Person', email: 'new@test.dev', password: PASSWORD, confirmPassword: PASSWORD };
    const res = await api.register(body);
    expect(res.email).toBe('new@test.dev');
    expect(await getAccessToken()).toBeNull();
    expect(await codeOf(api.register(body))).toBe('EMAIL_IN_USE');
  });

  it('maps validation issues to fields', async () => {
    try {
      await api.register({ name: 'A Person', email: 'x@test.dev', password: 'weak', confirmPassword: 'weak' });
      throw new Error('should fail');
    } catch (err) {
      expect(fieldErrors(err)).toHaveProperty('password');
    }
  });

  it('signs the user out when the server rejects the token', async () => {
    await saveTokens({ accessToken: 'revoked', refreshToken: 'rf_revoked' });
    const handler = jest.fn();
    const off = onUnauthorized(handler);
    expect(await codeOf(api.getMe())).toBe('INVALID_TOKEN');
    expect(handler).toHaveBeenCalled();
    expect(await getAccessToken()).toBeNull();
    off?.();
  });
});

describe('profile completion (§4)', () => {
  it('blocks registration until the profile is complete', async () => {
    const user = await signIn('fresh@test.dev');
    expect(user.onboardingCompleted).toBe(false);
    expect(await codeOf(api.registerForEvent('bplan-workshop'))).toBe('ONBOARDING_REQUIRED');

    const form = await api.getOnboarding();
    expect(form.form.professions.length).toBeGreaterThan(0);

    await api.saveOnboarding({
      firstName: 'Fresh',
      lastName: 'User',
      phoneNumber: '+91 90000 00000',
      country: 'India',
      pincode: '302017',
      profession: 'COLLEGE_STUDENT',
      instituteName: 'MNIT Jaipur',
    });
    expect((await api.getMe()).onboardingCompleted).toBe(true);
    await expect(api.registerForEvent('bplan-workshop')).resolves.toBeDefined();
  });
});

describe('event registration (§3.4, §12.2)', () => {
  it('shows a signed-out visitor the sign-in state', async () => {
    const p = await api.getParticipation('bplan-workshop');
    expect(p.signedIn).toBe(false);
    expect(p.registered).toBe(false);
  });

  it('registers, refuses a second time, and cancels', async () => {
    await signIn('aarav@test.dev');
    expect((await api.getParticipation('bplan-workshop')).eligible).toBe(true);

    await api.registerForEvent('bplan-workshop');
    expect((await api.getParticipation('bplan-workshop')).registered).toBe(true);
    const listed = (await api.listAllEvents('main')).find((e) => e.slug === 'bplan-workshop');
    expect(listed?.isRegistered).toBe(true);

    expect(await codeOf(api.registerForEvent('bplan-workshop'))).toBe('ALREADY_REGISTERED');

    await api.cancelRegistration('bplan-workshop');
    expect((await api.getParticipation('bplan-workshop')).registered).toBe(false);
  });

  it('respects closed registration and eligibility', async () => {
    await signIn('aarav@test.dev');
    expect(await codeOf(api.registerForEvent('opening-ceremony'))).toBe('REGISTRATION_CLOSED');
    expect((await api.getParticipation('school-pitch')).eligible).toBe(false);
  });

  it("asks for valid startup details for Founders' 10", async () => {
    await signIn('aarav@test.dev');
    expect((await api.getParticipation('founders-10')).event.asksStartupDetails).toBe(true);
    expect(await codeOf(api.registerForEvent('founders-10'))).toBe('STARTUP_DETAILS_REQUIRED');

    const startup = { companyName: 'Acme Labs Pvt Ltd', startupName: 'Acme', privateLimited: true as const };
    try {
      await api.registerForEvent('founders-10', { ...startup, cin: 'BAD' });
      throw new Error('should fail');
    } catch (err) {
      expect(fieldErrors(err)).toHaveProperty(['startup.cin']);
    }
    await api.registerForEvent('founders-10', { ...startup, cin: 'U72900RJ2024PTC012345' });
    expect((await api.getParticipation('founders-10')).registered).toBe(true);
  });
});

describe('teams (§5.2)', () => {
  it('creates, joins, guards the leader, removes and disbands', async () => {
    const leader = await signIn('leader@test.dev');
    expect(await codeOf(api.registerForEvent('genisys'))).toBe('TEAM_REGISTRATION_REQUIRED');

    const { team } = await api.createTeam('genisys', 'Rocket');
    expect(team.joinCode).toHaveLength(6); // joined below in lower case: codes are case-insensitive

    await signIn('member@test.dev');
    expect(await codeOf(api.joinTeam('genisys', 'ZZZZZZ'))).toBe('TEAM_NOT_FOUND');
    await api.joinTeam('genisys', team.joinCode.toLowerCase());
    const asMember = await api.getParticipation('genisys');
    expect(asMember.team?.members).toHaveLength(2);
    expect(asMember.team?.isLeader).toBe(false);
    const memberId = asMember.team!.members.find((m) => m.role === 'MEMBER')!.userId;

    await signIn('leader@test.dev');
    const asLeader = await api.getParticipation('genisys');
    expect(asLeader.team?.isLeader).toBe(true);
    expect(asLeader.team?.status).toBe('READY');
    expect(asLeader.team?.members.find((m) => m.role === 'LEADER')?.userId).toBe(leader.id);
    expect(await codeOf(api.leaveTeam('genisys'))).toBe('LEADER_HAS_MEMBERS');

    await api.removeTeamMember('genisys', memberId);
    const left = await api.leaveTeam('genisys');
    expect(left.disbanded).toBe(true);
    expect((await api.getParticipation('genisys')).team).toBeNull();
  });
});
