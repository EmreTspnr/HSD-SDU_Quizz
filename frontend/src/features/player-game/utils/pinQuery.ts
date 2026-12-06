const VALID_PIN_PATTERN = /^\d{6}$/;

/**
 * URL arama parametrelerinden geçerli 6 haneli oda PIN'ini okur.
 * Eksik ya da biçimi bozuk değerleri kırpmadan/düzeltmeden null döndürür.
 */
export function parsePinQueryParam(searchParams: URLSearchParams): string | null {
  const raw = searchParams.get('pin');
  if (raw !== null && VALID_PIN_PATTERN.test(raw)) {
    return raw;
  }
  return null;
}
