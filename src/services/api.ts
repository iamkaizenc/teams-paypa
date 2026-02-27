/**
 * Artisan API İstemcisi — Teams Bot versiyonu.
 * Telegram botundaki src/services/api.ts'in platform-bağımsız kopyası.
 * Telegram-spesifik kodlar (chat_id bazlı timeout hariçler vb.) temizlenmiştir.
 */
import axios from 'axios';
import { API_ENDPOINTS, USE_MOCK_API } from '../config';
import type {
    ApiResponse, DPBalance, SiteBalance, DepartmentBalance,
    DailyPartner, DailyDepartment, WalletBalance, BalanceData,
    ClosingData, PastBalanceData,
} from '../types';

const TIMEOUT = 10000; // 10sn (Vercel kısıtlaması yok, daha rahat timeout)

function getTime() {
    return new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
}

function parseTurkishNumber(str: string): number {
    if (!str || typeof str !== 'string') return 0;
    return parseFloat(str.replace(/\./g, '').replace(',', '.'));
}

// ─── DP Kasa ─────────────────────────────────────────
export async function fetchDPBalances(): Promise<ApiResponse<DPBalance[]>> {
    try {
        const res = await axios.get<ApiResponse<DPBalance[]>>(API_ENDPOINTS.dp, { timeout: TIMEOUT });
        return res.data;
    } catch (e: any) {
        console.error('❌ DP API hatası:', e.message);
        return { success: false, data: [], error: e.message };
    }
}

// ─── Site Kasaları ────────────────────────────────────
interface SiteApiResponse {
    data: { [key: string]: { name: string; total: string; deposit?: string; withdrawal?: string; deposit_commission?: string; withdrawal_commission?: string } };
}

export async function fetchSiteBalances(identifier?: number | string, useRevenue?: boolean, useDetail?: boolean): Promise<ApiResponse<SiteBalance[]>> {
    let url = '';
    try {
        if (useDetail && identifier) {
            url = `${API_ENDPOINTS.siteDetailBase}/${identifier}/partner`;
        } else if (useRevenue) {
            url = API_ENDPOINTS.siteRevenue;
        } else if (identifier) {
            url = `${API_ENDPOINTS.site}?chat_id=${identifier}`;
        } else {
            url = API_ENDPOINTS.site;
        }

        console.error('🔍 [API] fetchSiteBalances - URL:', url);
        const res = await axios.get<SiteApiResponse>(url, { timeout: TIMEOUT });

        if (useDetail && identifier) {
            if (!res.data?.data) return { success: false, data: [], error: 'API response formatı geçersiz' };
            return { success: true, data: res.data.data as any, updated_at: getTime() };
        }

        const sites: SiteBalance[] = Object.entries(res.data.data).map(([id, site]) => ({
            name: site.name,
            site_name: site.name,
            balance: parseTurkishNumber(site.total),
            id: parseInt(id),
        }));
        const totalBalance = sites.reduce((sum, s) => sum + s.balance, 0);
        return { success: true, data: sites, total_balance: totalBalance, updated_at: getTime() };
    } catch (e: any) {
        console.error('❌ [API] Site API hatası:', e.message, 'URL:', url);
        if (e.code === 'ECONNABORTED' || e.name === 'AbortError' || e.message?.includes('timeout')) {
            return { success: false, data: [], error: 'API yanıt vermedi (timeout). Lütfen tekrar deneyin.' };
        }
        if (e.response?.status === 500) {
            return { success: false, data: [], error: 'Şu anda kısa bir güncelleme sebebiyle komut pasiftir.' };
        }
        return { success: false, data: [], error: e.message || 'Bilinmeyen hata' };
    }
}

// ─── Departman Kasaları ──────────────────────────────
interface DepartmentApiResponse {
    data: { [key: string]: { name: string; total: string; deposit?: string; withdrawal?: string; deposit_commission?: string; withdrawal_commission?: string } };
}

export async function fetchDepartmentBalances(identifier?: number | string, useRevenue?: boolean, useDetail?: boolean): Promise<ApiResponse<DepartmentBalance[]>> {
    let url = '';
    try {
        if (useDetail && identifier) {
            url = `${API_ENDPOINTS.departmanDetailBase}/${identifier}/department`;
        } else if (useRevenue) {
            url = API_ENDPOINTS.departmanRevenue;
        } else if (identifier) {
            url = `${API_ENDPOINTS.departman}?chat_id=${identifier}`;
        } else {
            url = API_ENDPOINTS.departman;
        }

        console.error('🔍 [API] fetchDepartmentBalances - URL:', url);
        const res = await axios.get<DepartmentApiResponse>(url, { timeout: TIMEOUT });

        if (useDetail && identifier) {
            return { success: true, data: res.data.data as any, updated_at: getTime() };
        }

        const departments: DepartmentBalance[] = Object.entries(res.data.data).map(([id, dept]) => ({
            name: dept.name,
            department_name: dept.name,
            balance: parseTurkishNumber(dept.total),
            id: parseInt(id),
        }));
        const totalBalance = departments.reduce((sum, d) => sum + d.balance, 0);
        return { success: true, data: departments, total_balance: totalBalance, updated_at: getTime() };
    } catch (e: any) {
        console.error('❌ [API] Departman API hatası:', e.message, 'URL:', url);
        if (e.code === 'ECONNABORTED' || e.name === 'AbortError' || e.message?.includes('timeout')) {
            return { success: false, data: [], error: 'API yanıt vermedi (timeout). Lütfen tekrar deneyin.' };
        }
        if (e.response?.status === 500) {
            return { success: false, data: [], error: 'Şu anda kısa bir güncelleme sebebiyle komut pasiftir.' };
        }
        return { success: false, data: [], error: e.message || 'Bilinmeyen hata' };
    }
}

// ─── Gün Sonu ────────────────────────────────────────
export async function fetchDailyPartners(): Promise<{ success: boolean; data?: DailyPartner[]; error?: string }> {
    try {
        const url = API_ENDPOINTS.dailies.partners;
        const res = await axios.get<{ data: DailyPartner[] }>(url, { timeout: TIMEOUT });
        if (res.data?.data && Array.isArray(res.data.data)) {
            return { success: true, data: res.data.data };
        }
        return { success: false, error: 'Gün sonu partner verileri alınamadı' };
    } catch (e: any) {
        console.error('❌ [API] Gün sonu partners hatası:', e.message);
        return { success: false, error: e.message };
    }
}

export async function fetchDailyDepartments(): Promise<{ success: boolean; data?: DailyDepartment[]; error?: string }> {
    try {
        const url = API_ENDPOINTS.dailies.departments;
        const res = await axios.get<{ data: DailyDepartment[] }>(url, { timeout: TIMEOUT });
        if (res.data?.data && Array.isArray(res.data.data)) {
            return { success: true, data: res.data.data };
        }
        return { success: false, error: 'Gün sonu departman verileri alınamadı' };
    } catch (e: any) {
        console.error('❌ [API] Gün sonu departments hatası:', e.message);
        return { success: false, error: e.message };
    }
}

// ─── Cüzdan ──────────────────────────────────────────
export async function fetchWalletBalances(): Promise<{ success: boolean; data?: WalletBalance[]; error?: string }> {
    try {
        const url = API_ENDPOINTS.wallets.balance;
        const res = await axios.get<{ data: WalletBalance[] }>(url, { timeout: 30000 });
        if (res.data?.data && Array.isArray(res.data.data)) {
            return { success: true, data: res.data.data };
        }
        return { success: false, error: 'Cüzdan bakiyeleri alınamadı' };
    } catch (e: any) {
        console.error('❌ [API] Wallet hatası:', e.message);
        return { success: false, error: e.message };
    }
}

// ─── Yatırım / Çekim ────────────────────────────────
export async function fetchBalance(): Promise<{ success: boolean; data?: BalanceData; error?: string }> {
    try {
        const url = API_ENDPOINTS.balance;
        const res = await axios.get<{ data: BalanceData }>(url, { timeout: 30000 });
        if (res.data?.data) {
            return { success: true, data: res.data.data };
        }
        return { success: false, error: 'Yatırım/Çekim bakiyeleri alınamadı' };
    } catch (e: any) {
        console.error('❌ [API] Balance hatası:', e.message);
        return { success: false, error: e.message };
    }
}

// ─── Kapanış ─────────────────────────────────────────
export async function fetchClosing(): Promise<{ success: boolean; data?: ClosingData; error?: string }> {
    try {
        const url = API_ENDPOINTS.closing;
        const res = await axios.get<{ data: ClosingData }>(url, { timeout: TIMEOUT });
        if (res.data?.data) {
            return { success: true, data: res.data.data };
        }
        return { success: false, error: 'Kapanış rakamları alınamadı' };
    } catch (e: any) {
        console.error('❌ [API] Closing hatası:', e.message);
        return { success: false, error: e.message };
    }
}

// ─── Geçmiş Bakiye ───────────────────────────────────
export async function fetchPastBalance(dateType?: 'weekly' | 'monthly'): Promise<{ success: boolean; data?: PastBalanceData; error?: string }> {
    try {
        let url = API_ENDPOINTS.pastBalance;
        if (dateType) url += `?date=${dateType}`;

        const res = await axios.get<{ data: PastBalanceData }>(url, { timeout: TIMEOUT });
        if (res.data?.data) {
            let processedData: PastBalanceData = {};
            const rawData = res.data.data;

            if (dateType === 'weekly' || dateType === 'monthly') {
                for (const dateKey in rawData) {
                    const dateValue = rawData[dateKey] as any;
                    if (dateValue && typeof dateValue === 'object' && dateKey in dateValue) {
                        processedData[dateKey] = dateValue[dateKey];
                    } else {
                        processedData[dateKey] = dateValue;
                    }
                }
            } else {
                processedData = rawData;
            }
            return { success: true, data: processedData };
        }
        return { success: false, error: 'Geçmiş bakiye verileri alınamadı' };
    } catch (e: any) {
        console.error('❌ [API] PastBalance hatası:', e.message);
        return { success: false, error: e.message };
    }
}
