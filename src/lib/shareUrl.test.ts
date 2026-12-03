import { describe, expect, it } from 'vitest';
import { buildShareUrl, parseShareParams } from './shareUrl';

describe('share URL', () => {
  it('round-trips special characters and emoji', () => {
    const values = ['Fish & Chips', '50% off #1', '🍕'];
    const url = buildShareUrl(values, 'https://x/');
    expect(parseShareParams(new URL(url).search)).toEqual(values);
  });

  it('parses links in the existing ?0=..&1=.. format', () => {
    expect(parseShareParams('?0=Pizza&1=Sushi')).toEqual(['Pizza', 'Sushi']);
  });

  it('returns values in numeric key order', () => {
    expect(parseShareParams('?2=c&10=k&1=b&0=a')).toEqual(['a', 'b', 'c', 'k']);
  });

  it('ignores non-numeric keys', () => {
    expect(parseShareParams('?utm=x&0=a&b1=y&1=b')).toEqual(['a', 'b']);
  });

  it('returns null for fewer than two numeric keys', () => {
    expect(parseShareParams('?0=a&x=b')).toBeNull();
  });
});
