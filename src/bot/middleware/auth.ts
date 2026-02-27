import { ADMIN_IDS } from '../../config';

/**
 * Kullanıcının admin olup olmadığını kontrol eder.
 * Teams'te userId Azure AD Object ID (GUID) formatındadır.
 */
export function isAdmin(userId: string): boolean {
    return ADMIN_IDS.includes(userId);
}

/**
 * Rate limit kontrolü.
 * channelId + command bazında son çalıştırma zamanını tutar.
 */
const rateLimitMap = new Map<string, number>();

export function checkRateLimit(channelId: string, command: string, limitSeconds: number): boolean {
    const key = `${channelId}:${command}`;
    const now = Date.now();
    const last = rateLimitMap.get(key);

    if (last && (now - last) < limitSeconds * 1000) {
        return false; // Rate limited
    }

    rateLimitMap.set(key, now);
    return true; // OK
}

/**
 * Rate limit mesajı oluştur
 */
export function getRateLimitMessage(command: string, limitSeconds: number): string {
    return `⏳ \`${command}\` komutu çok sık kullanıldı. Lütfen ${limitSeconds} saniye bekleyin.`;
}
