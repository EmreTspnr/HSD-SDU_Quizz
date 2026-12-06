import { describe, expect, it } from 'vitest';
import { parsePinQueryParam } from './pinQuery';

describe('parsePinQueryParam', () => {
  it.each([
    { query: 'pin=482910', expected: '482910', label: 'valid 6-digit PIN' },
    { query: 'pin=007123', expected: '007123', label: 'valid 6-digit PIN with leading zeros' },
    { query: 'pin=482910&utm=qr', expected: '482910', label: 'valid PIN with extra params' },
    {
      query: 'pin=111111&pin=222222',
      expected: '111111',
      label: 'duplicate pin params uses first value',
    },
  ])('returns $expected for $label ($query)', ({ query, expected }) => {
    expect(parsePinQueryParam(new URLSearchParams(query))).toBe(expected);
  });

  it.each([
    { query: '', label: 'missing pin param' },
    { query: 'pin=', label: 'empty pin param' },
    { query: 'pin=abc', label: 'alphabetic pin' },
    { query: 'pin=12a456', label: 'alphanumeric pin (must not strip letters)' },
    { query: 'pin=12345', label: 'too short (5 digits)' },
    { query: 'pin=1234567', label: 'too long (7 digits, must not truncate)' },
    { query: 'pin=123%20456', label: 'whitespace inside pin' },
    { query: 'PIN=482910', label: 'wrong parameter casing' },
  ])('returns null for $label ($query)', ({ query }) => {
    expect(parsePinQueryParam(new URLSearchParams(query))).toBeNull();
  });
});
