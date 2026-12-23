import { numberTargets } from '../core/numbering';
import { suggestPhrases } from '../core/phrases';
import { resolve } from '../core/resolve';
import type { Target } from '../core/types';

const target = (label: string): Target => ({
  id: label,
  label,
  kicker: 'OPENING',
  run: () => {},
});

const home = numberTargets(
  [
    'Identity',
    'Financial',
    'Health',
    'Vehicle',
    'Education',
    'Property',
    'Aadhaar card',
    'Sale deed — Plot 118, Ahmedabad',
    'Emergency profile',
  ].map(target),
);

const emergency = numberTargets(
  [
    'Meera Sharma',
    'Suresh Sharma',
    'Dr. Anjali Rao',
    'Ambulance 108',
    'Police 100',
    'Fire 101',
    'Send location + details',
  ].map(target),
);

const hit = (input: string | number, targets = home) => {
  const result = resolve(input, targets);
  return result.type === 'target' ? result.target.n : result.type;
};

describe('numbering', () => {
  it('is positional, from 1, and does not touch the source items', () => {
    const source = [target('a'), target('b')];
    expect(numberTargets(source).map(t => t.n)).toEqual([1, 2]);
    expect(source[0]).not.toHaveProperty('n');
  });

  it('renumbers a filtered list', () => {
    const source = [target('a'), target('b'), target('c')];
    const [first] = numberTargets(source.slice(2));
    expect([first.label, first.n]).toEqual(['c', 1]);
  });
});

describe('resolve', () => {
  it.each([
    [4, 4],
    ['4', 4],
    ['four', 4],
    [' Four. ', 4],
    ['vehicle', 4],
    ['AADHAAR', 7],
    ['plot', 8],
  ])('accepts %p', (input, n) => expect(hit(input)).toBe(n));

  it.each([0, '0', 'zero', 'back', 'go back', 'Back'])(
    'treats %p as back',
    input => expect(hit(input)).toBe('back'),
  );

  it('reports digits as the spoken word', () => {
    expect(resolve(4, home).heard).toBe('four');
  });

  it('prefers an on-screen emergency target, else jumps', () => {
    expect(hit('emergency')).toBe(9);
    expect(hit('sos')).toBe('emergency');
    expect(hit('emergency', [])).toBe('emergency');
  });

  it.each(['passport', '', '   ', '12'])('misses on %p', input =>
    expect(hit(input)).toBe('none'),
  );

  it('never turns an out-of-range number into a label match', () => {
    expect(hit(8, emergency)).toBe('none');
    expect(hit('eight', emergency)).toBe('none');
    expect(hit('10', emergency)).toBe('none');
  });

  it('matches a longer number only as a whole token', () => {
    expect(hit('108', emergency)).toBe(4);
    expect(hit('100', emergency)).toBe(5);
  });
});

describe('commands', () => {
  const places = numberTargets(['Apollo Pharmacy', 'Sterling'].map(target));
  const pharmacy = {
    phrase: 'pharmacy',
    label: 'Pharmacy only',
    kicker: 'SHOWING' as const,
    run: () => {},
  };

  it('needs the whole phrase, and beats a partial label match', () => {
    expect(resolve('Pharmacy', places, [pharmacy]).type).toBe('command');
    expect(resolve('apollo pharmacy', places, [pharmacy]).type).toBe('target');
    expect(resolve('pharm', places, [pharmacy]).type).toBe('target');
    expect(resolve('pharmacy', places).type).toBe('target');
  });

  it('is suggested unless already active', () => {
    expect(suggestPhrases(places, [pharmacy])).toContain('pharmacy');
    expect(
      suggestPhrases(places, [{ ...pharmacy, active: true }]),
    ).not.toContain('pharmacy');
  });
});

describe('suggestPhrases', () => {
  it('offers first, fourth, a name and back', () => {
    expect(suggestPhrases(home)).toEqual([
      'one',
      'four',
      'Identity',
      'go back',
    ]);
  });

  it('only suggests phrases that resolve', () => {
    for (const targets of [home, emergency, home.slice(0, 2), []]) {
      for (const phrase of suggestPhrases(targets)) {
        expect(resolve(phrase, targets).type).not.toBe('none');
      }
    }
  });
});
