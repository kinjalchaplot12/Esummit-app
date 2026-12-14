import { clearEntryQr, loadEntryQr, saveEntryQr } from '../entryQrCache';

const qr = { text: 'ESUMMIT27:abc', png: 'data:image/png;base64,AAAA' };

describe('entry QR cache', () => {
  beforeEach(() => clearEntryQr());

  it('returns the saved QR for the same account', async () => {
    await saveEntryQr('user-1', qr);
    expect(await loadEntryQr('user-1')).toEqual(qr);
  });

  it("never returns another account's QR", async () => {
    await saveEntryQr('user-1', qr);
    expect(await loadEntryQr('user-2')).toBeNull();
  });

  it('is empty after sign-out', async () => {
    await saveEntryQr('user-1', qr);
    await clearEntryQr();
    expect(await loadEntryQr('user-1')).toBeNull();
  });
});
