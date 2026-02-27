/**
 * /partner ve /provider komut handler'ları — Teams Bot (Legacy)
 * 
 * Legacy API'den partner ve sağlayıcı kasa listelerini çeker.
 */
import { TurnContext } from 'botbuilder';
import { fetchLegacyRevenuePartners, fetchLegacyRevenueDepartments } from '../../services/legacy-api';
import { getTeamsChannelLegacy } from '../../services/supabase';
import { createTableReportCard, createStatusCard } from '../../cards/cardBuilder';
import { formatCurrency } from '../../helpers/format-teams';

/**
 * /partner — Legacy tüm partner kasa listesi
 */
export async function handlePartner(context: TurnContext): Promise<void> {
    const channelId = context.activity.channelData?.channel?.id
        || context.activity.conversation?.id || '';

    const channel = await getTeamsChannelLegacy(channelId);

    if (!channel) {
        await context.sendActivity({
            attachments: [
                createStatusCard('warning', 'Kanal Kayıtlı Değil (Legacy)', 'Bu kanal Legacy sisteminde kayıtlı değil. `/kurulum SITE2` ile kaydedin.')
            ]
        });
        return;
    }

    await context.sendActivity('⏳ Partner kasaları yükleniyor (Legacy)...');

    try {
        const result = await fetchLegacyRevenuePartners();
        if (!result.success || !result.data || result.data.length === 0) {
            await context.sendActivity({
                attachments: [
                    createStatusCard('error', 'Veri Yok', result.error || 'Legacy partner verisi bulunamadı.')
                ]
            });
            return;
        }

        const headers = ['Partner', 'Bakiye'];
        const rows = result.data.map(p => [p.name, formatCurrency(p.balance)]);

        if (result.total_balance !== undefined) {
            rows.push(['**Toplam**', `**${formatCurrency(result.total_balance)}**`]);
        }

        const card = createTableReportCard(
            '🌐 Legacy Partner Kasaları',
            headers,
            rows,
            `📅 ${new Date().toLocaleDateString('tr-TR')} ${new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}`
        );
        await context.sendActivity({ attachments: [card] });
    } catch (error: any) {
        console.error('❌ /partner hatası:', error);
        await context.sendActivity({
            attachments: [
                createStatusCard('error', 'Hata', error.message || 'Partner kasaları alınamadı.')
            ]
        });
    }
}

/**
 * /provider — Legacy tüm sağlayıcı kasa listesi
 */
export async function handleProvider(context: TurnContext): Promise<void> {
    const channelId = context.activity.channelData?.channel?.id
        || context.activity.conversation?.id || '';

    const channel = await getTeamsChannelLegacy(channelId);

    if (!channel) {
        await context.sendActivity({
            attachments: [
                createStatusCard('warning', 'Kanal Kayıtlı Değil (Legacy)', 'Bu kanal Legacy sisteminde kayıtlı değil. `/kurulum PROVIDER` ile kaydedin.')
            ]
        });
        return;
    }

    await context.sendActivity('⏳ Sağlayıcı kasaları yükleniyor (Legacy)...');

    try {
        const result = await fetchLegacyRevenueDepartments();
        if (!result.success || !result.data || result.data.length === 0) {
            await context.sendActivity({
                attachments: [
                    createStatusCard('error', 'Veri Yok', result.error || 'Legacy sağlayıcı verisi bulunamadı.')
                ]
            });
            return;
        }

        const headers = ['Sağlayıcı', 'Bakiye'];
        const rows = result.data.map(p => [p.name, formatCurrency(p.balance)]);

        if (result.total_balance !== undefined) {
            rows.push(['**Toplam**', `**${formatCurrency(result.total_balance)}**`]);
        }

        const card = createTableReportCard(
            '🔌 Legacy Sağlayıcı Kasaları',
            headers,
            rows,
            `📅 ${new Date().toLocaleDateString('tr-TR')} ${new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}`
        );
        await context.sendActivity({ attachments: [card] });
    } catch (error: any) {
        console.error('❌ /provider hatası:', error);
        await context.sendActivity({
            attachments: [
                createStatusCard('error', 'Hata', error.message || 'Sağlayıcı kasaları alınamadı.')
            ]
        });
    }
}
