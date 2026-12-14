import { appRouteForLink } from '../appLinks';

describe('appRouteForLink', () => {
  it('opens website event links on the event screen', () => {
    expect(appRouteForLink('https://esummit.ecellmnit.org.in/events/esummit27-genisys')).toBe('/event/esummit27-genisys');
    expect(appRouteForLink('https://esummit.ecellmnit.org.in/schools/events/esummit27-student-bazaar/')).toBe(
      '/event/esummit27-student-bazaar',
    );
    expect(appRouteForLink('/events/esummit27-ramp?utm_source=whatsapp')).toBe('/event/esummit27-ramp');
  });
  it('leaves everything else alone', () => {
    expect(appRouteForLink('https://esummit.ecellmnit.org.in/events')).toBeNull();
    expect(appRouteForLink('https://evil.example.com/events/esummit27-genisys')).toBeNull();
    expect(appRouteForLink('/event/esummit27-genisys')).toBeNull();
    expect(appRouteForLink('esummit://notifications')).toBeNull();
  });
});
