import { eventShareMessage, eventWebUrl } from '../shareEvent';

describe('eventWebUrl', () => {
  it('uses the website page for the event, School Track events under /schools/events', () => {
    expect(eventWebUrl('esummit27-genisys', 'MAIN')).toBe('https://esummit.ecellmnit.org.in/events/esummit27-genisys');
    expect(eventWebUrl('esummit27-x', 'BOTH')).toBe('https://esummit.ecellmnit.org.in/events/esummit27-x');
    expect(eventWebUrl('esummit27-student-bazaar', 'SCHOOLS')).toBe(
      'https://esummit.ecellmnit.org.in/schools/events/esummit27-student-bazaar',
    );
  });
});

describe('eventShareMessage', () => {
  const base = {
    slug: 'esummit27-genisys',
    name: 'Genisys',
    track: 'MAIN' as const,
    istDate: '2027-01-16',
    startTime: '10:00',
    dateTba: false,
    venue: 'VLTC',
  };
  it('name, when and where, then the link on its own line', () => {
    expect(eventShareMessage(base)).toBe(
      'Genisys at E-Summit ’27\nSat, 16 Jan, 10:00, VLTC\nhttps://esummit.ecellmnit.org.in/events/esummit27-genisys',
    );
  });
  it('says the date is to be announced when it is', () => {
    expect(eventShareMessage({ ...base, dateTba: true, istDate: null }).split('\n')[1]).toBe('Date to be announced, VLTC');
  });
});
