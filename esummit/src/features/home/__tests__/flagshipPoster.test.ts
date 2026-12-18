import { flagshipPoster } from '../flagshipPosters';

describe('flagshipPoster', () => {
  it('gives each flagship event its own poster', () => {
    expect(flagshipPoster('esummit27-genisys')).not.toBeNull();
    expect(flagshipPoster('esummit27-ramp-x-cozycare')).not.toBeNull();
    expect(flagshipPoster('esummit27-ramp-x-kaptaan')).not.toBeNull();
    expect(flagshipPoster('esummit27-ramp-x-cozycare')).not.toBe(flagshipPoster('esummit27-ramp-x-kaptaan'));
  });
  it('falls back to the series poster for a new event of the series', () => {
    expect(flagshipPoster('esummit27-ramp-x-someone')).toBe(flagshipPoster('esummit27-ramp'));
  });
  it('has no poster for other events', () => {
    expect(flagshipPoster('esummit27-rampage')).toBeNull();
    expect(flagshipPoster('esummit27-schools')).toBeNull();
  });
});
