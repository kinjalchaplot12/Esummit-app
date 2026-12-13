import { apiEvent, ist } from '../../../test/events';
import { parseBlocks, parseInline, stripFormatting } from '../FormattedText';
import { eligibilityLabel, timeLabel, toAppEvent } from '../model';

describe('toAppEvent (India time)', () => {
  it('shows UTC instants in India time and finds the summit day', () => {
    const e = toAppEvent(apiEvent({ slug: 'x', date: '2027-01-16T04:00:00.000Z', endsAt: ist('2027-01-16', '11:00') }));
    expect(e.istDate).toBe('2027-01-16');
    expect(timeLabel(e)).toBe('09:30 – 11:00');
    expect(e.day).toBe(1); // 16 Jan is Day 1
  });

  it('uses the India date, not the UTC date, near midnight', () => {
    const e = toAppEvent(apiEvent({ slug: 'x', date: '2027-01-16T19:00:00.000Z' })); // 00:30 on the 17th in India
    expect(e.istDate).toBe('2027-01-17');
    expect(e.day).toBe(2); // 17 Jan is Day 2
  });

  it('ignores the placeholder date when the date is to be announced', () => {
    const e = toAppEvent(apiEvent({ slug: 'x', dateTba: true }));
    expect([e.startsAt, e.istDate, e.day]).toEqual([null, null, null]);
    expect(timeLabel(e)).toBe('Time to be announced');
  });

  it('works out seats left and picks the card image first', () => {
    const e = toAppEvent(
      apiEvent({ slug: 'x', capacity: 60, registeredCount: 46, cardImageUrl: 'https://c', bannerImageUrl: 'https://b' }),
    );
    expect(e.seatsLeft).toBe(14);
    expect(e.image).toBe('https://c');
    expect(e.bannerImage).toBe('https://b');
  });

  it('describes who can join', () => {
    expect(eligibilityLabel([])).toBeNull();
    expect(eligibilityLabel(['SCHOOL_STUDENT'])).toBe('Only for school students');
    expect(eligibilityLabel(['COLLEGE_STUDENT', 'PROFESSIONAL'])).toBe('Only for college students and professionals');
  });
});

describe('FormattedText parsing (§3.1)', () => {
  it('splits headings, paragraphs, bullets and numbered lists', () => {
    const blocks = parseBlocks('# About\nLine one\nline two\n\n- a\n* b\n\n1. first\n2) second');
    expect(blocks.map((b) => b.kind)).toEqual(['heading', 'paragraph', 'bullets', 'numbered']);
  });

  it('turns marks into styles and keeps only safe links', () => {
    const spans = parseInline('**Bold** and *it* see [site](https://x.org) or [bad](javascript:alert(1))');
    expect(spans.find((s) => s.bold)?.text).toBe('Bold');
    expect(spans.find((s) => s.italic)?.text).toBe('it');
    expect(spans.find((s) => s.text === 'site')?.url).toBe('https://x.org');
    expect(spans.find((s) => s.text === 'bad')?.url).toBeUndefined();
  });

  it('never leaves raw marks in plain previews', () => {
    expect(stripFormatting('# Title\n**Bold** _x_ [link](https://a.b)')).toBe('Title Bold x link');
  });
});
