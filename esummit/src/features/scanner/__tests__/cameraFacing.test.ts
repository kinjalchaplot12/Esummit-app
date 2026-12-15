import { parseFacing } from '../cameraFacing';

describe('parseFacing', () => {
  it('remembers the front camera', () => {
    expect(parseFacing('front')).toBe('front');
  });
  it('uses the back camera otherwise', () => {
    expect(parseFacing('back')).toBe('back');
    expect(parseFacing(null)).toBe('back');
    expect(parseFacing(undefined)).toBe('back');
    expect(parseFacing('selfie')).toBe('back');
  });
});
