import { validatePass } from '../validatePass';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
}));

describe('validatePass', () => {
  it('checks in a valid pass, then reports it as already checked in', async () => {
    const first = await validatePass('ES1.ES27-AAAA-0001');
    expect(first).toEqual({ status: 'valid', attendeeName: 'Attendee Name 1', tierName: 'Pass Name 1' });

    const second = await validatePass('ES1.ES27-AAAA-0001');
    expect(second.status).toBe('already');
    expect(second.checkedInAt).toEqual(expect.any(String));
  });

  it('reports a pass checked in before the session as already checked in', async () => {
    expect((await validatePass('ES1.ES27-AAAA-0003')).status).toBe('already');
  });

  it.each(['', 'https://example.com', 'ES1.', 'ES1.ES27-ZZZZ-9999', 'ES27-AAAA-0002'])(
    'rejects %p',
    async (qr) => {
      expect(await validatePass(qr)).toEqual({ status: 'invalid' });
    },
  );
});
