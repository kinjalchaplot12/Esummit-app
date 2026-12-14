import { createScanGate, forgetLastCode, SEEN_AGAIN_AFTER_MS, shouldCheck } from '../scanGate';

describe('scan gate (one result per QR in view)', () => {
  it('checks a QR once while it stays in view, even for 10 seconds', () => {
    const gate = createScanGate();
    const checks = [];
    for (let t = 0; t <= 10_000; t += 100) checks.push(shouldCheck(gate, 'A', t, 'ready'));
    expect(checks.filter(Boolean)).toHaveLength(1);
  });

  it('checks the same QR again after it has been out of view for about 3 seconds', () => {
    const gate = createScanGate();
    expect(shouldCheck(gate, 'A', 0, 'ready')).toBe(true);
    expect(shouldCheck(gate, 'A', SEEN_AGAIN_AFTER_MS - 1, 'ready')).toBe(false);
    expect(shouldCheck(gate, 'A', 2 * SEEN_AGAIN_AFTER_MS, 'ready')).toBe(true);
  });

  it('checks a different QR at once', () => {
    const gate = createScanGate();
    expect(shouldCheck(gate, 'A', 0, 'ready')).toBe(true);
    expect(shouldCheck(gate, 'B', 50, 'ready')).toBe(true);
  });

  it('sends one request at a time, then checks the next person', () => {
    const gate = createScanGate();
    expect(shouldCheck(gate, 'A', 0, 'ready')).toBe(true);
    expect(shouldCheck(gate, 'A', 100, 'busy')).toBe(false);
    expect(shouldCheck(gate, 'B', 150, 'busy')).toBe(false); // ignored while A is checked
    expect(shouldCheck(gate, 'A', 400, 'ready')).toBe(false); // A is still in view
    expect(shouldCheck(gate, 'B', 500, 'ready')).toBe(true); // B is checked once A is done
  });

  it('treats the QR in view while a reason box is open as already seen', () => {
    const gate = createScanGate();
    expect(shouldCheck(gate, 'A', 0, 'ready')).toBe(true);
    expect(shouldCheck(gate, 'A', 5_000, 'paused')).toBe(false); // box open (e.g. undo)
    expect(shouldCheck(gate, 'A', 5_100, 'ready')).toBe(false); // box closed, A still there
  });

  it('forgets the last code when the mode changes', () => {
    const gate = createScanGate();
    expect(shouldCheck(gate, 'A', 0, 'ready')).toBe(true);
    forgetLastCode(gate);
    expect(shouldCheck(gate, 'A', 100, 'ready')).toBe(true);
  });
});
