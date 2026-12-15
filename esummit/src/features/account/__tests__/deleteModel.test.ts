import type { DeletePreview } from '../../../lib/schemas';
import { canConfirmDelete, deleteConsequences, teamLine } from '../deleteModel';

const base: DeletePreview = {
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
};

describe('teamLine', () => {
  it('describes each team outcome', () => {
    expect(teamLine({ event: 'Genisys', team: 'Rocket', outcome: 'LEAVE' })).toBe('You leave Rocket (Genisys)');
    expect(teamLine({ event: 'Genisys', team: 'Rocket', outcome: 'HAND_OVER', newLeader: 'Riya Shah' })).toBe(
      'Riya Shah becomes the leader of Rocket (Genisys)',
    );
    expect(teamLine({ event: 'Genisys', team: 'Rocket', outcome: 'DELETE_TEAM' })).toBe(
      'Rocket (Genisys) is deleted, with its uploads',
    );
  });
});

describe('deleteConsequences', () => {
  it('lists only what applies', () => {
    const lines = deleteConsequences({ ...base, registrations: 2, filesDeleted: 1, keepsLogin: true });
    expect(lines).toContain('Your 2 event registrations are removed');
    expect(lines).toContain('1 uploaded file is deleted');
    expect(lines).toContain('Your login is kept for the E-Cell MNIT website');
    expect(lines.some((l) => l.includes('Campus Ambassador'))).toBe(false);
  });
  it('mentions ambassador and influencer data', () => {
    const lines = deleteConsequences({ ...base, isAmbassador: true, isInfluencer: true, influencerVotes: 3 });
    expect(lines).toContain('Your Campus Ambassador record and referrals are deleted');
    expect(lines).toContain('3 Influencer Summit votes you gave are deleted');
  });
});

describe('canConfirmDelete', () => {
  it('needs DELETE typed exactly and the password when asked', () => {
    expect(canConfirmDelete('DELETE', 'pw', true)).toBe(true);
    expect(canConfirmDelete('delete', 'pw', true)).toBe(false);
    expect(canConfirmDelete('DELETE', '', true)).toBe(false);
    expect(canConfirmDelete('DELETE', '', false)).toBe(true);
  });
});
