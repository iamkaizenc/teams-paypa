import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../config';

// ─── Supabase Client ─────────────────────────────────
let supabase: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
    if (!supabase) {
        if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
            throw new Error('SUPABASE_URL veya SUPABASE_ANON_KEY tanımlanmamış!');
        }
        supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    }
    return supabase;
}

// ─── Teams Kanal Tipi ────────────────────────────────
export type TeamsChannelType = 'SITE' | 'DEPARTMAN' | 'DEVIR_KASA' | 'GUN_SONU' | 'GUN_SONU_TEST';
export type TeamsChannelTypeLegacy = 'SITE2' | 'PROVIDER';

// ─── Teams Channel (Artisan) ─────────────────────────
export interface TeamsChannel {
    id?: number;
    channel_id: string;
    team_id?: string;
    type: TeamsChannelType;
    name?: string;
    site_id?: string;
    department_id?: string;
    last_uygunluk_value?: string;
    last_bloke_value?: string;
    created_at?: string;
    updated_at?: string;
}

// ─── Teams Channel Legacy ────────────────────────────
export interface TeamsChannelLegacy {
    id?: number;
    channel_id: string;
    team_id?: string;
    type: TeamsChannelTypeLegacy;
    name?: string;
    external_id?: string;
    partner_ids?: string;
    department_ids?: string;
    last_uygunluk_value?: string;
    last_bloke_value?: string;
    created_at?: string;
    updated_at?: string;
}

// ─── Kanal Kayıt / Okuma ─────────────────────────────

/** Kanal bilgisini DB'den oku (Artisan) */
export async function getTeamsChannel(channelId: string): Promise<TeamsChannel | null> {
    const { data, error } = await getSupabase()
        .from('teams_channels')
        .select('*')
        .eq('channel_id', channelId)
        .single();

    if (error) {
        if (error.code === 'PGRST116') return null; // Not found
        console.error('❌ getTeamsChannel hatası:', error.message);
        return null;
    }
    return data as TeamsChannel;
}

/** Kanal bilgisini DB'den oku (Legacy) */
export async function getTeamsChannelLegacy(channelId: string): Promise<TeamsChannelLegacy | null> {
    const { data, error } = await getSupabase()
        .from('teams_channels_legacy')
        .select('*')
        .eq('channel_id', channelId)
        .single();

    if (error) {
        if (error.code === 'PGRST116') return null;
        console.error('❌ getTeamsChannelLegacy hatası:', error.message);
        return null;
    }
    return data as TeamsChannelLegacy;
}

/** Kanalı kaydet veya güncelle (Artisan) */
export async function upsertTeamsChannel(channel: TeamsChannel): Promise<TeamsChannel | null> {
    const { data, error } = await getSupabase()
        .from('teams_channels')
        .upsert(
            { ...channel, updated_at: new Date().toISOString() },
            { onConflict: 'channel_id' }
        )
        .select()
        .single();

    if (error) {
        console.error('❌ upsertTeamsChannel hatası:', error.message);
        return null;
    }
    return data as TeamsChannel;
}

/** Kanalı kaydet veya güncelle (Legacy) */
export async function upsertTeamsChannelLegacy(channel: TeamsChannelLegacy): Promise<TeamsChannelLegacy | null> {
    const { data, error } = await getSupabase()
        .from('teams_channels_legacy')
        .upsert(
            { ...channel, updated_at: new Date().toISOString() },
            { onConflict: 'channel_id' }
        )
        .select()
        .single();

    if (error) {
        console.error('❌ upsertTeamsChannelLegacy hatası:', error.message);
        return null;
    }
    return data as TeamsChannelLegacy;
}

/** Belirli tipteki tüm kanalları getir (Artisan) */
export async function getTeamsChannelsByType(type: TeamsChannelType): Promise<TeamsChannel[]> {
    const { data, error } = await getSupabase()
        .from('teams_channels')
        .select('*')
        .eq('type', type);

    if (error) {
        console.error(`❌ getTeamsChannelsByType(${type}) hatası:`, error.message);
        return [];
    }
    return (data || []) as TeamsChannel[];
}

/** Belirli tipteki tüm kanalları getir (Legacy) */
export async function getTeamsChannelsLegacyByType(type: TeamsChannelTypeLegacy): Promise<TeamsChannelLegacy[]> {
    const { data, error } = await getSupabase()
        .from('teams_channels_legacy')
        .select('*')
        .eq('type', type);

    if (error) {
        console.error(`❌ getTeamsChannelsLegacyByType(${type}) hatası:`, error.message);
        return [];
    }
    return (data || []) as TeamsChannelLegacy[];
}
