import type { ScannerModeOption } from '../../../lib/schemas';
import { modeLabel, pickMode } from '../scannerMode';

const gate: ScannerModeOption = { mode: 'GATE', eventId: null, label: 'Gate' };
const f10: ScannerModeOption = { mode: 'EVENT', eventId: 'cm1', label: "Founders' 10", slug: 'esummit27-founders-10' };

describe('scanner mode', () => {
  it('labels the modes for the dropdown', () => {
    expect(modeLabel(gate)).toBe('Gate entry');
    expect(modeLabel(f10)).toBe("Event: Founders' 10");
  });

  it('keeps the remembered choice while it is still offered', () => {
    expect(pickMode([gate, f10], 'EVENT:cm1')).toBe(f10);
  });

  it('falls back to the gate when the remembered event is gone', () => {
    expect(pickMode([gate, f10], 'EVENT:gone')).toBe(gate);
    expect(pickMode([gate], null)).toBe(gate);
  });

  it('has nothing to pick without modes', () => {
    expect(pickMode([], 'GATE')).toBeNull();
  });
});
