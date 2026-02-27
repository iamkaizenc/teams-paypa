import 'dotenv/config';

// ─── Legacy API (Provider / Partner dünyası) ─────────
export const LEGACY_API_BASE = process.env.LEGACY_API_BASE || 'https://paypa-legacy.on-forge.com';

export const LEGACY_API_ENDPOINTS = {
    revenue: `${LEGACY_API_BASE}/api/revenue`,
    daily: `${LEGACY_API_BASE}/api/daily`,
    detail: `${LEGACY_API_BASE}/api/detail`,
};

// ─── Legacy Hedef Kanal ID'leri ──────────────────────
// Teams'te bunlar conversation/channel ID olacak (GUID formatı)
export const LEGACY_DEVIR_KASA_CHANNEL_ID = process.env.LEGACY_DEVIR_KASA_CHANNEL_ID || '';
export const GUNSONU_CHANNEL_ID = process.env.GUNSONU_CHANNEL_ID || '';
export const GUNSONU_TEST_CHANNEL_ID = process.env.GUNSONU_TEST_CHANNEL_ID || '';
export const LEGACY_PROVIDER_UYGUNLUK_TARGET_CHANNEL_ID = process.env.LEGACY_PROVIDER_UYGUNLUK_TARGET_CHANNEL_ID || '';
export const LEGACY_PROVIDER_BLOKE_TARGET_CHANNEL_ID = process.env.LEGACY_PROVIDER_BLOKE_TARGET_CHANNEL_ID || '';
