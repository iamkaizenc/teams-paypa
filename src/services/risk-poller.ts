/**
 * Risk Poller — Teams Bot
 * 
 * Telegram botundaki risk-poller.ts'in Teams adaptasyonu.
 * DP bakiyelerini periyodik olarak kontrol eder, limitleri aşan
 * departmanlar için Adaptive Card uyarıları gönderir.
 * 
 * Supabase tabloları: Telegram botuyla aynı (risk_settings, risk_custom_limits, vb.)
 * Fark: Telegram mesajları yerine Teams Adaptive Card / proaktif mesaj.
 * 
 * NOT: Proaktif mesaj göndermek için ConversationReference gereklidir.
 * Azure Bot Registration yapılmadan bu dosya "dry-run" modunda çalışır
 * (loglar üretir ama mesaj göndermez).
 */
import axios from 'axios';
import { CardFactory } from 'botbuilder';
import { getSupabase } from './supabase';
import { formatCurrency } from '../helpers/format-teams';
import { trackError } from '../helpers/error-tracker';

// ─── Tipler ──────────────────────────────────────────
export interface RiskSettings {
    id: number;
    api_endpoint: string;
    auto_refresh_seconds: number;
    near_limit_threshold: number;
    reopen_threshold: number;
    auto_passive: boolean;
    high_balance_alert_threshold?: number | null;
    updated_at: string;
}

export interface RiskDp {
    dpKey: string;
    name: string;
    balance: number;
    limit: number | null;
    status: 'active' | 'passive';
    ratio: number;
}

export interface RiskSnapshot {
    items: RiskDp[];
    updatedAt: Date;
    settings: RiskSettings;
}

// ─── Supabase Okuma ──────────────────────────────────
async function getSettings(): Promise<RiskSettings> {
    const { data, error } = await getSupabase()
        .from('risk_settings')
        .select('*')
        .order('id', { ascending: true })
        .limit(1)
        .single();

    if (error || !data) {
        return {
            id: 1,
            api_endpoint: '',
            auto_refresh_seconds: 5,
            near_limit_threshold: 0.8,
            reopen_threshold: 0.5,
            auto_passive: false,
            updated_at: new Date().toISOString(),
        };
    }
    return data as RiskSettings;
}

async function getCustomLimits(): Promise<Array<{ dp_key: string; limit: number | null }>> {
    const { data, error } = await getSupabase()
        .from('risk_custom_limits')
        .select('dp_key, limit');
    if (error || !data) return [];
    return data;
}

async function getStatuses(dpKeys: string[]): Promise<Record<string, 'active' | 'passive'>> {
    if (dpKeys.length === 0) return {};
    const { data, error } = await getSupabase()
        .from('risk_dp_statuses')
        .select('dp_key, status')
        .in('dp_key', dpKeys);
    if (error || !data) return {};
    const map: Record<string, 'active' | 'passive'> = {};
    for (const row of data) map[row.dp_key] = row.status;
    return map;
}

// ─── Parse & Snapshot ────────────────────────────────
function normalizeDpKey(name: string): string {
    return name.trim().toUpperCase()
        .replace(/[^A-Z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .replace(/_+/g, '_');
}

function parseTurkishNumber(str: string): number {
    if (!str || typeof str !== 'string') return 0;
    return parseFloat(str.replace(/\./g, '').replace(',', '.'));
}

function parseApiData(payload: any): Array<{ name: string; balance: number }> {
    if (!payload) return [];

    // Array format: { data: [ { department: { name: "..." }, calculations: { total: "..." } } ] }
    if (Array.isArray(payload?.data)) {
        return payload.data
            .map((item: any) => ({
                name: item?.department?.name || item?.name || '',
                balance: parseTurkishNumber(item?.calculations?.total || item?.total || '0,00'),
            }))
            .filter((item: any) => item.name);
    }

    // Object format: { data: { "1": { name: "...", total: "..." } } }
    if (payload?.data && typeof payload.data === 'object') {
        return Object.values(payload.data)
            .map((item: any) => ({
                name: item?.name || '',
                balance: parseTurkishNumber(item?.total || '0,00'),
            }))
            .filter((item: any) => item.name);
    }

    return [];
}

/**
 * Risk snapshot oluştur (Telegram'daki getRiskSnapshot karşılığı)
 */
export async function getRiskSnapshot(): Promise<RiskSnapshot> {
    const settings = await getSettings();
    const endpoint = settings.api_endpoint;

    if (!endpoint) {
        throw new Error('API endpoint tanımlı değil.');
    }

    const url = endpoint.includes('?')
        ? `${endpoint}&_t=${Date.now()}`
        : `${endpoint}?_t=${Date.now()}`;

    const res = await axios.get(url, { timeout: 10000 });
    const rawItems = parseApiData(res.data);

    if (rawItems.length === 0) {
        throw new Error('API\'den veri alınamadı veya parse edilemedi.');
    }

    const dpKeys = rawItems.map(item => normalizeDpKey(item.name));

    const [customLimits, statusMap] = await Promise.all([
        getCustomLimits(),
        getStatuses(dpKeys),
    ]);

    const items: RiskDp[] = rawItems.map((item) => {
        const dpKey = normalizeDpKey(item.name);
        const custom = customLimits.find(l => l.dp_key === dpKey);
        const limit = custom?.limit ?? null;
        const status = statusMap[dpKey] || 'active';
        const ratio = limit && limit > 0 ? item.balance / limit : 0;

        return { dpKey, name: item.name, balance: item.balance, limit, status, ratio };
    });

    return { items, updatedAt: new Date(), settings };
}

/**
 * Risk snapshot'ı analiz et ve özetini döndür
 */
export function analyzeSnapshot(snapshot: RiskSnapshot) {
    const { items, settings } = snapshot;
    const active = items.filter(i => i.status === 'active');
    const passive = items.filter(i => i.status === 'passive');
    const exceeded = active.filter(i => i.limit !== null && i.balance > i.limit);
    const near = active.filter(i =>
        i.limit !== null && i.balance <= i.limit && i.ratio >= settings.near_limit_threshold
    );
    const reopen = passive.filter(i =>
        i.limit !== null && i.ratio <= settings.reopen_threshold
    );

    return { active, passive, exceeded, near, reopen };
}

/**
 * Risk özet Adaptive Card'ı oluştur
 */
export function createRiskSummaryCard(snapshot: RiskSnapshot) {
    const summary = analyzeSnapshot(snapshot);

    const exceededFacts = summary.exceeded.map(dp => ({
        title: `🔴 ${dp.name}`,
        value: `${formatCurrency(dp.balance)} / ${dp.limit ? formatCurrency(dp.limit) : '—'}`,
    }));

    const nearFacts = summary.near.map(dp => ({
        title: `🟡 ${dp.name}`,
        value: `${formatCurrency(dp.balance)} / ${dp.limit ? formatCurrency(dp.limit) : '—'} (${Math.round(dp.ratio * 100)}%)`,
    }));

    const body: any[] = [
        { type: 'TextBlock', text: '📊 Risk Özeti', weight: 'Bolder', size: 'Large' },
        {
            type: 'FactSet', facts: [
                { title: 'Toplam DP', value: `${snapshot.items.length}` },
                { title: 'Aktif', value: `${summary.active.length}` },
                { title: 'Pasif', value: `${summary.passive.length}` },
                { title: '⚠️ Limit Aşan', value: `${summary.exceeded.length}` },
                { title: '🟡 Limite Yakın', value: `${summary.near.length}` },
                { title: '♻️ Yeniden Açılacak', value: `${summary.reopen.length}` },
            ]
        },
        { type: 'TextBlock', text: `Son güncelleme: ${snapshot.updatedAt.toLocaleTimeString('tr-TR')}`, size: 'Small', isSubtle: true },
    ];

    if (exceededFacts.length > 0) {
        body.push({ type: 'TextBlock', text: '🔴 Limiti Aşanlar', weight: 'Bolder', color: 'Attention', spacing: 'Medium' });
        body.push({ type: 'FactSet', facts: exceededFacts });
    }

    if (nearFacts.length > 0) {
        body.push({ type: 'TextBlock', text: '🟡 Limite Yaklaşanlar', weight: 'Bolder', color: 'Warning', spacing: 'Medium' });
        body.push({ type: 'FactSet', facts: nearFacts });
    }

    return CardFactory.adaptiveCard({
        type: 'AdaptiveCard',
        $schema: 'http://adaptivecards.io/schemas/adaptive-card.json',
        version: '1.4',
        body,
    });
}

/**
 * Risk poller tick — bir sefer çalıştır (cron'dan çağrılır)
 * 
 * Teams'te proaktif mesaj göndermek için Azure Bot Registration gerekli.
 * Şimdilik sadece loglama yapar ve snapshot'ı döndürür.
 */
export async function runRiskPollerTick(): Promise<{
    success: boolean;
    snapshot?: RiskSnapshot;
    error?: string;
}> {
    try {
        console.error('🔄 [RISK] Risk poller tick başlatılıyor...');
        const startTime = Date.now();

        const snapshot = await getRiskSnapshot();
        const summary = analyzeSnapshot(snapshot);

        const duration = Date.now() - startTime;
        console.error(`✅ [RISK] Tick tamamlandı (${duration}ms): ${snapshot.items.length} DP, ${summary.exceeded.length} limit aşımı, ${summary.near.length} yaklaşan`);

        // TODO: Azure Bot Registration yapıldıktan sonra
        // proaktif mesaj ile risk kanalına Adaptive Card gönder
        if (summary.exceeded.length > 0) {
            console.error(`⚠️ [RISK] ${summary.exceeded.length} DP limiti aştı!`);
            for (const dp of summary.exceeded) {
                console.error(`  🔴 ${dp.name}: ${formatCurrency(dp.balance)} / ${dp.limit ? formatCurrency(dp.limit) : '—'}`);
            }
        }

        return { success: true, snapshot };
    } catch (error: any) {
        trackError('RISK_POLLER', error);
        return { success: false, error: error.message };
    }
}
