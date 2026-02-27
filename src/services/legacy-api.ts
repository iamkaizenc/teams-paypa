/**
 * Legacy (Site2 / Provider) API istemcisi — Teams Bot versiyonu.
 * Telegram botundaki src/services/legacy-api.ts'in kopyası.
 */
import axios from 'axios';
import { LEGACY_API_BASE } from '../config-legacy';
import type { DailyPartner, DailyDepartment } from '../types';

const BASE = LEGACY_API_BASE.replace(/\/+$/, '');
const API_BASE = /\/api(\/|$)/.test(BASE) ? BASE : `${BASE}/api`;
const DAILIES_PARTNERS = `${API_BASE}/bot/dailies/partners`;
const DAILIES_DEPARTMENTS = `${API_BASE}/bot/dailies/departments`;
const REVENUE_PARTNERS = `${API_BASE}/bot/revenue/partners`;
const REVENUE_DEPARTMENTS = `${API_BASE}/bot/revenue/departments`;

const TIMEOUT = 10000;

function parseTurkishNumber(str: string): number {
    if (!str || typeof str !== 'string') return 0;
    return parseFloat(str.replace(/\./g, '').replace(',', '.'));
}

// ─── Legacy Gün Sonu ─────────────────────────────────
export async function fetchLegacyDailyPartners(): Promise<{ success: boolean; data?: DailyPartner[]; error?: string }> {
    console.error(`🔗 [LEGACY_API] fetchLegacyDailyPartners: ${DAILIES_PARTNERS}`);
    try {
        const res = await axios.get<{ data: DailyPartner[] }>(DAILIES_PARTNERS, { timeout: TIMEOUT });
        if (res.data?.data && Array.isArray(res.data.data)) {
            return { success: true, data: res.data.data };
        }
        return { success: false, error: 'Legacy gün sonu partner verileri alınamadı' };
    } catch (e: any) {
        const msg = e.response?.data?.message || e.message || 'Bilinmeyen hata';
        console.error(`❌ [LEGACY_API] fetchLegacyDailyPartners: ${msg}`);
        return { success: false, error: msg };
    }
}

export async function fetchLegacyDailyDepartments(): Promise<{ success: boolean; data?: DailyDepartment[]; error?: string }> {
    console.error(`🔗 [LEGACY_API] fetchLegacyDailyDepartments: ${DAILIES_DEPARTMENTS}`);
    try {
        const res = await axios.get<{ data: DailyDepartment[] }>(DAILIES_DEPARTMENTS, { timeout: TIMEOUT });
        if (res.data?.data && Array.isArray(res.data.data)) {
            return { success: true, data: res.data.data };
        }
        return { success: false, error: 'Legacy gün sonu sağlayıcı verileri alınamadı' };
    } catch (e: any) {
        const msg = e.response?.data?.message || e.message || 'Bilinmeyen hata';
        console.error(`❌ [LEGACY_API] fetchLegacyDailyDepartments: ${msg}`);
        return { success: false, error: msg };
    }
}

// ─── Legacy Revenue (Partner/Provider Listesi) ───────
export async function fetchLegacyRevenuePartners(): Promise<{
    success: boolean;
    data?: Array<{ name: string; balance: number; id?: number }>;
    total_balance?: number;
    error?: string;
}> {
    console.error(`🔗 [LEGACY_API] fetchLegacyRevenuePartners: ${REVENUE_PARTNERS}`);
    try {
        const res = await axios.get<{ data: any }>(REVENUE_PARTNERS, { timeout: TIMEOUT });
        const raw = res.data?.data ?? res.data;
        if (!raw || typeof raw !== 'object') return { success: false, error: 'Legacy partner verileri alınamadı' };

        let items: Array<{ name: string; balance: number; id?: number }>;
        if (Array.isArray(raw)) {
            items = raw.map((s: any) => ({
                name: s.name || s.partner?.name || `Partner ${s.id}`,
                balance: parseTurkishNumber(s.total || s.calculations?.total || '0'),
                id: s.id,
            }));
        } else {
            items = Object.entries(raw).map(([id, s]: [string, any]) => ({
                name: s.name || `Partner ${id}`,
                balance: parseTurkishNumber(s.total || '0'),
                id: parseInt(id),
            }));
        }
        const total_balance = items.reduce((sum, i) => sum + i.balance, 0);
        return { success: true, data: items, total_balance };
    } catch (e: any) {
        const msg = e.response?.data?.message || e.message || 'Bilinmeyen hata';
        console.error(`❌ [LEGACY_API] fetchLegacyRevenuePartners: ${msg}`);
        return { success: false, error: msg };
    }
}

export async function fetchLegacyRevenueDepartments(): Promise<{
    success: boolean;
    data?: Array<{ name: string; balance: number; id?: number }>;
    total_balance?: number;
    error?: string;
}> {
    console.error(`🔗 [LEGACY_API] fetchLegacyRevenueDepartments: ${REVENUE_DEPARTMENTS}`);
    try {
        const res = await axios.get<{ data: any }>(REVENUE_DEPARTMENTS, { timeout: TIMEOUT });
        const raw = res.data?.data ?? res.data;
        if (!raw || typeof raw !== 'object') return { success: false, error: 'Legacy sağlayıcı verileri alınamadı' };

        let items: Array<{ name: string; balance: number; id?: number }>;
        if (Array.isArray(raw)) {
            items = raw.map((s: any) => ({
                name: s.name || s.department?.name || `Sağlayıcı ${s.id}`,
                balance: parseTurkishNumber(s.total || s.calculations?.total || '0'),
                id: s.id,
            }));
        } else {
            items = Object.entries(raw).map(([id, s]: [string, any]) => ({
                name: s.name || `Sağlayıcı ${id}`,
                balance: parseTurkishNumber(s.total || '0'),
                id: parseInt(id),
            }));
        }
        const total_balance = items.reduce((sum, i) => sum + i.balance, 0);
        return { success: true, data: items, total_balance };
    } catch (e: any) {
        const msg = e.response?.data?.message || e.message || 'Bilinmeyen hata';
        console.error(`❌ [LEGACY_API] fetchLegacyRevenueDepartments: ${msg}`);
        return { success: false, error: msg };
    }
}

// ─── Legacy Detail (Kasa Detay) ──────────────────────
export async function fetchLegacyDetailPartner(identifier: number | string): Promise<{ success: boolean; data?: any; error?: string }> {
    const url = `${API_BASE}/bot/revenue/detail/${identifier}/partner`;
    console.error(`🔗 [LEGACY_API] fetchLegacyDetailPartner: ${url}`);
    try {
        const res = await axios.get<{ data: any }>(url, { timeout: TIMEOUT });
        let data = res.data?.data ?? res.data;
        if (data && typeof data === 'object' && !Array.isArray(data)) {
            const inner = (data as any).data ?? (data as any).partners;
            if (inner && typeof inner === 'object' && !Array.isArray(inner)) data = inner;
        }
        if (data != null) return { success: true, data };
        return { success: false, error: 'Legacy partner verisi alınamadı' };
    } catch (e: any) {
        const msg = e.response?.data?.message || e.message || 'Bilinmeyen hata';
        console.error(`❌ [LEGACY_API] fetchLegacyDetailPartner: ${msg}`);
        return { success: false, error: msg };
    }
}

export async function fetchLegacyDetailDepartment(identifier: number | string): Promise<{ success: boolean; data?: any; error?: string }> {
    const url = `${API_BASE}/bot/revenue/detail/${identifier}/department`;
    console.error(`🔗 [LEGACY_API] fetchLegacyDetailDepartment: ${url}`);
    try {
        const res = await axios.get<{ data: any }>(url, { timeout: TIMEOUT });
        const data = res.data?.data ?? res.data;
        if (data != null) return { success: true, data };
        return { success: false, error: 'Legacy departman verisi alınamadı' };
    } catch (e: any) {
        const msg = e.response?.data?.message || e.message || 'Bilinmeyen hata';
        console.error(`❌ [LEGACY_API] fetchLegacyDetailDepartment: ${msg}`);
        return { success: false, error: msg };
    }
}
