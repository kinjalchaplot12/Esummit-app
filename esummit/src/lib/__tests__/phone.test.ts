import { telUrl } from '../phone';

describe('telUrl', () => {
  it('keeps a leading + and the digits only', () => {
    expect(telUrl('+91 98000-00000')).toBe('tel:+919800000000');
    expect(telUrl('(0141) 252 9000')).toBe('tel:01412529000');
    expect(telUrl(' 108 ')).toBe('tel:108');
  });
  it('refuses things that are not numbers', () => {
    expect(telUrl('')).toBeNull();
    expect(telUrl('call us')).toBeNull();
  });
});
