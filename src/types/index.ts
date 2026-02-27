export type GroupType = 'DEVIR_KASA' | 'SITE' | 'DEPARTMAN' | 'GUN_SONU' | 'GUN_SONU_TEST';

export interface Group {
    chat_id?: number;
    channel_id?: string; // Teams channel ID
    type: GroupType;
    name?: string;
    site_id?: number | string | null;
    department_id?: number | null;
    last_bloke_value?: string | null;
    last_uygunluk_value?: string | null;
    created_at?: Date;
}

export interface BalanceItem {
    name: string;
    balance: number;
    currency?: string;
}

export interface ApiResponse<T> {
    success: boolean;
    data: T;
    total_balance?: number;
    updated_at?: string;
    error?: string;
}

export interface DPBalance extends BalanceItem { dp_name: string; }
export interface SiteBalance extends BalanceItem {
    site_name: string;
    id?: number;
}
export interface DepartmentBalance extends BalanceItem {
    department_name: string;
    id?: number;
}

// Gün sonu verileri
export interface DailyPartner {
    id: number;
    chat_id: string | number;
    issued_at: string;
    last_at?: string;
    partner: {
        name: string;
        state: number;
        deposit_commission: string;
        transfer_commission: string;
        withdrawal_commission: string;
    };
    calculations: {
        fund: string;
        total: string;
        payout: string;
        expense: string;
        turnover: string;
        transfer: string;
        total_deposit: { amount: string; commission: string };
        total_withdrawal: { amount: string; commission: string };
        total_commission: string;
        transfer_commission: string;
    };
}

export interface DailyDepartment {
    id: number;
    chat_id: string | number;
    issued_at: string;
    department: {
        name: string;
        state: number;
        deposit_commission: string;
        transfer_commission: string;
        withdrawal_commission: string;
    };
    calculations: {
        fund: string;
        total: string;
        payout: string;
        expense: string;
        turnover: string;
        transfer: string;
        total_deposit: { amount: string; commission: string };
        total_withdrawal: { amount: string; commission: string };
        total_commission: string;
        transfer_commission: string;
    };
}

// Cüzdan bakiyesi
export interface WalletBalance {
    address: string;
    trxBalance: string;
    usdtBalance: string;
    convertedTrxTryBalance: string;
    convertedUsdtTryBalance: string;
}

// Yatırım/Çekim bakiyesi
export interface BalanceData {
    deposits: { total: string; count: number };
    withdraws: { total: string; count: number };
}

// Kapanış verileri
export interface ClosingData {
    deposit: string;
    withdrawal: string;
    partner_commission: string;
    department_commission: string;
    calculated_commission: string;
}

// Geçmiş bakiye
export interface PastBalanceData {
    [date: string]: {
        deposit: string;
        withdrawal: string;
        partner_commission: string;
        department_commission: string;
        calculated_commission: string;
    };
}
