/**
 * Delete account (mobile-app-guide.md §4.1, mobile-api-v1.md §4.4): what the screen says
 * will happen, built only from the server's preview, and when the Delete button works.
 */

import type { DeletePreview, DeleteTeam } from '../../lib/schemas';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** One team line: "You leave Rocket (Genisys)" / "Riya Shah becomes the leader of …" / "… is deleted". */
export function teamLine(t: DeleteTeam): string {
  const name = `${t.team} (${t.event})`;
  if (t.outcome === 'HAND_OVER') {
    return t.newLeader ? `${t.newLeader} becomes the leader of ${name}` : `You hand over ${name}`;
  }
  if (t.outcome === 'DELETE_TEAM') return `${name} is deleted, with its uploads`;
  return `You leave ${name}`;
}

/** The list of what deleting does, in the order of the guide (§4.1 step 3). */
export function deleteConsequences(p: DeletePreview): string[] {
  const lines: string[] = [];
  lines.push(
    p.registrations > 0
      ? `Your ${plural(p.registrations, 'event registration is', 'event registrations are')} removed`
      : 'Your event registrations are removed',
  );
  for (const t of p.teams) lines.push(teamLine(t));
  if (p.filesDeleted > 0) lines.push(`${plural(p.filesDeleted, 'uploaded file is', 'uploaded files are')} deleted`);
  if (p.isAmbassador) lines.push('Your Campus Ambassador record and referrals are deleted');
  if (p.isInfluencer) {
    lines.push('Your Influencer Summit application, voting link and the votes you received are deleted');
  }
  if (p.influencerVotes > 0) {
    lines.push(`${plural(p.influencerVotes, 'Influencer Summit vote', 'Influencer Summit votes')} you gave are deleted`);
  }
  lines.push('Your notifications are deleted');
  lines.push("You're signed out everywhere: this phone, other devices and the website");
  if (p.keepsLogin) lines.push('Your login is kept for the E-Cell MNIT website');
  return lines;
}

/** The Delete button works only after typing DELETE exactly, and the password when needed. */
export function canConfirmDelete(confirm: string, password: string, needsPassword: boolean): boolean {
  return confirm.trim() === 'DELETE' && (!needsPassword || password.length > 0);
}
