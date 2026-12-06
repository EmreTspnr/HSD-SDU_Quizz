import { describe, expect, it } from 'vitest';
import { buildLobbyJoinUrl, generateQrMatrix } from './qrCode';

describe('buildLobbyJoinUrl', () => {
  it('encodes /play with the active 6-digit room PIN query parameter', () => {
    expect(buildLobbyJoinUrl('http://192.168.1.10:5173', '482910')).toBe(
      'http://192.168.1.10:5173/play?pin=482910',
    );
  });

  it('preserves leading zeros in the 6-digit PIN', () => {
    expect(buildLobbyJoinUrl('https://quiz.example.com', '007123')).toBe(
      'https://quiz.example.com/play?pin=007123',
    );
  });

  it('strips whitespace from formatted PINs', () => {
    expect(buildLobbyJoinUrl('http://192.168.1.10:5173', '482 910')).toBe(
      'http://192.168.1.10:5173/play?pin=482910',
    );
    expect(buildLobbyJoinUrl('http://192.168.1.10:5173', ' 007\t123\n')).toBe(
      'http://192.168.1.10:5173/play?pin=007123',
    );
  });

  it('handles origins with trailing slashes cleanly', () => {
    expect(buildLobbyJoinUrl('http://192.168.1.10:5173/', '482910')).toBe(
      'http://192.168.1.10:5173/play?pin=482910',
    );
  });

  it('omits the pin query parameter when the PIN is empty or malformed', () => {
    expect(buildLobbyJoinUrl('http://192.168.1.10:5173', '')).toBe(
      'http://192.168.1.10:5173/play',
    );
    expect(buildLobbyJoinUrl('http://192.168.1.10:5173', 'abc')).toBe(
      'http://192.168.1.10:5173/play',
    );
    expect(buildLobbyJoinUrl('http://192.168.1.10:5173', '12345')).toBe(
      'http://192.168.1.10:5173/play',
    );
    expect(buildLobbyJoinUrl('http://192.168.1.10:5173', '1234567')).toBe(
      'http://192.168.1.10:5173/play',
    );
    expect(buildLobbyJoinUrl('http://192.168.1.10:5173', '12a456')).toBe(
      'http://192.168.1.10:5173/play',
    );
  });

  it('produces a URL that generates a valid QR matrix at EC level M', () => {
    const joinUrl = buildLobbyJoinUrl('http://192.168.1.10:5173', '482910');
    const matrix = generateQrMatrix(joinUrl, 'M');

    expect(matrix.size).toBeGreaterThanOrEqual(21);
    expect(matrix.modules).toHaveLength(matrix.size);
    expect(matrix.modules[0]).toHaveLength(matrix.size);
  });
});
