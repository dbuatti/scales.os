import { describe, expect, it } from 'vitest';
import { loginPath, sanitizeReturnTo } from './return-to';

describe('sanitizeReturnTo', () => {
  it('keeps internal paths with query and hash', () => {
    expect(sanitizeReturnTo('/progress?tab=technique')).toBe('/progress?tab=technique');
    expect(sanitizeReturnTo('/reader#books')).toBe('/reader#books');
    expect(sanitizeReturnTo('/')).toBe('/');
  });

  it('rejects external and protocol-relative URLs', () => {
    expect(sanitizeReturnTo('https://evil.example/phish')).toBe('/');
    expect(sanitizeReturnTo('//evil.example/phish')).toBe('/');
    expect(sanitizeReturnTo('/\\evil.example')).toBe('/');
    expect(sanitizeReturnTo('progress')).toBe('/');
  });

  it('rejects auth loops and junk', () => {
    expect(sanitizeReturnTo('/login')).toBe('/');
    expect(sanitizeReturnTo('/login?next=/progress')).toBe('/');
    expect(sanitizeReturnTo('/reset-password')).toBe('/');
    expect(sanitizeReturnTo('/landing')).toBe('/');
    expect(sanitizeReturnTo(null)).toBe('/');
    expect(sanitizeReturnTo('')).toBe('/');
    expect(sanitizeReturnTo('/progress with spaces')).toBe('/');
    expect(sanitizeReturnTo(`/${'a'.repeat(600)}`)).toBe('/');
  });

  it('honours a custom fallback', () => {
    expect(sanitizeReturnTo(null, '/reader')).toBe('/reader');
  });
});

describe('loginPath', () => {
  it('omits next for the home destination', () => {
    expect(loginPath('/')).toBe('/login');
    expect(loginPath('https://evil.example')).toBe('/login');
  });

  it('encodes the intended destination', () => {
    expect(loginPath('/progress?tab=history')).toBe('/login?next=%2Fprogress%3Ftab%3Dhistory');
  });
});
