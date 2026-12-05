/**
 * Yeniden bağlanma için oyuncu oturumu: { pin, reconnectToken }.
 * localStorage gizli sekmede, dolu kotada ya da kapalı depolamada hata fırlatabilir;
 * bu yüzden her erişim try/catch içinde. Hata olursa oyun yine çalışır, sadece
 * sayfa yenilenince geri dönülemez.
 */

const STORAGE_KEY = 'hsd-quizz:player-session';

export interface PlayerSession {
  pin: string;
  reconnectToken: string;
}

function isPlayerSession(value: unknown): value is PlayerSession {
  if (typeof value !== 'object' || value === null) return false;
  const { pin, reconnectToken } = value as Record<string, unknown>;
  return (
    typeof pin === 'string' &&
    /^\d{6}$/.test(pin) &&
    typeof reconnectToken === 'string' &&
    reconnectToken.length > 0
  );
}

export function loadPlayerSession(): PlayerSession | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (isPlayerSession(parsed)) return parsed;
    // Bozuk ya da eski biçimli kayıt: bir daha denemeyelim
    window.localStorage.removeItem(STORAGE_KEY);
    return null;
  } catch {
    return null;
  }
}

export function savePlayerSession(session: PlayerSession): void {
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ pin: session.pin, reconnectToken: session.reconnectToken }),
    );
  } catch {
    // Depolama kullanılamıyor: oturum sadece bu sayfa açıkken (bellekte) geçerli
  }
}

export function clearPlayerSession(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Silinemediyse de sorun değil: geçersiz token'ı backend INVALID_TOKEN ile reddeder
  }
}
