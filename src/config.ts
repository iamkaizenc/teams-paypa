import 'dotenv/config';

// ─── Teams Bot Credentials ───────────────────────────
export const MICROSOFT_APP_ID = process.env.MICROSOFT_APP_ID || '';
export const MICROSOFT_APP_PASSWORD = process.env.MICROSOFT_APP_PASSWORD || '';

// ─── Admin IDs (Azure AD User IDs) ──────────────────
const adminIdsStr = process.env.ADMIN_IDS || '';
export const ADMIN_IDS: string[] = adminIdsStr
    .split(',')
    .map(id => id.trim())
    .filter(id => id.length > 0);

// ─── API Endpoints (Artisan) ─────────────────────────
export const API_BASE_URL = process.env.API_BASE_URL || 'https://api.example.com';
const BACKEND_BASE_URL = process.env.BACKEND_BASE_URL || 'https://artisan-legacy.on-forge.com/api';

export const API_ENDPOINTS = {
    dp: `${API_BASE_URL}/dp-kasa`,
    site: `${BACKEND_BASE_URL.replace('/api', '')}/api/telegram/live/partners`,
    departman: `${BACKEND_BASE_URL.replace('/api', '')}/api/telegram/live/departments`,
    siteRevenue: `${BACKEND_BASE_URL}/bot/revenue/partners`,
    departmanRevenue: `${BACKEND_BASE_URL}/bot/revenue/departments`,
    siteDetailBase: `${BACKEND_BASE_URL}/bot/revenue/detail`,
    departmanDetailBase: `${BACKEND_BASE_URL}/bot/revenue/detail`,
    teslimat: `${BACKEND_BASE_URL.replace('/api', '')}/api/telegram/tron-scan/explorer`,
    groups: {
        base: `${BACKEND_BASE_URL}/bot/groups`,
        get: (channelId: string) => `${BACKEND_BASE_URL}/bot/groups/${channelId}`,
        create: `${BACKEND_BASE_URL}/bot/groups`,
        update: (channelId: string) => `${BACKEND_BASE_URL}/bot/groups/${channelId}`,
    },
    entities: {
        partners: `${BACKEND_BASE_URL}/bot/entities/partners`,
        departments: `${BACKEND_BASE_URL}/bot/entities/departments`,
    },
    dailies: {
        partners: `${BACKEND_BASE_URL}/bot/dailies/partners`,
        departments: `${BACKEND_BASE_URL}/bot/dailies/departments`,
    },
    wallets: {
        balance: `${BACKEND_BASE_URL}/bot/wallets/balance`,
    },
    balance: `${BACKEND_BASE_URL}/bot/balance`,
    closing: `${BACKEND_BASE_URL}/bot/balance/closing`,
    pastBalance: `${BACKEND_BASE_URL}/bot/balance/past-balance`,
};

// ─── Rate Limit ──────────────────────────────────────
export const RATE_LIMIT_SECONDS = parseInt(process.env.RATE_LIMIT_SECONDS || '60');
export const USE_MOCK_API = process.env.USE_MOCK_API === 'true' || API_BASE_URL.includes('example.com');

// ─── Supabase ────────────────────────────────────────
export const SUPABASE_URL = process.env.SUPABASE_URL || '';
export const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || '';

// ─── Hedef Kanal ID'leri (Artisan) ───────────────────
// Not: Teams'te channel_id string (GUID) formatındadır.
// Bu sabitler, Teams'e geçişte güncellenmeli veya DB'den okunmalıdır.
export const DEPARTMAN_UYGUNLUK_CHANNEL_ID = process.env.DEPARTMAN_UYGUNLUK_CHANNEL_ID || '';
export const DEPARTMAN_BLOKE_CHANNEL_ID = process.env.DEPARTMAN_BLOKE_CHANNEL_ID || '';

// ─── Server Port ─────────────────────────────────────
export const PORT = parseInt(process.env.PORT || '3978');
