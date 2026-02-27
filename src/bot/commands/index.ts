import { TurnContext } from 'botbuilder';
import { createInfoCard, createStatusCard } from '../../cards/cardBuilder';
import { isAdmin } from '../middleware/auth';
import { getTeamsChannel, getTeamsChannelLegacy, upsertTeamsChannel, upsertTeamsChannelLegacy, TeamsChannelType, TeamsChannelTypeLegacy } from '../../services/supabase';

// ─── Geçerli tipler ──────────────────────────────────
const ARTISAN_TYPES: TeamsChannelType[] = ['SITE', 'DEPARTMAN', 'DEVIR_KASA', 'GUN_SONU', 'GUN_SONU_TEST'];
const LEGACY_TYPES: TeamsChannelTypeLegacy[] = ['SITE2', 'PROVIDER'];

/**
 * /start komutu — Hoş geldin mesajı ve komut listesi
 */
export async function handleStart(context: TurnContext): Promise<void> {
    const channelId = context.activity.conversation?.id || '';
    const channel = await getTeamsChannel(channelId);

    let commandList = '';
    if (channel) {
        switch (channel.type) {
            case 'DEVIR_KASA':
                commandList = '`/site` — Tüm site kasaları\n`/departman` — Tüm departman kasaları';
                break;
            case 'SITE':
            case 'DEPARTMAN':
                commandList = '`/kasa` — Kasa raporu\n`/uygunluk` — Uygunluk değeri\n`/bloke` — Bloke değeri';
                break;
            default:
                commandList = '`/kasa` — Kasa raporu';
        }
    } else {
        commandList = '`/kurulum [TIP]` — Bu kanalı kaydedin\n`/id` — Kanal bilgisi';
    }

    const card = createInfoCard(
        '🤖 PAYPA Teams Bot',
        `Hoş geldiniz! Bu bot finansal raporlama ve kasa yönetimi için tasarlanmıştır.\n\n**Kullanılabilir komutlar:**\n${commandList}\n\nKanal tipi: **${channel?.type || 'Kayıtlı değil'}**`
    );

    await context.sendActivity({ attachments: [card] });
}

/**
 * /id komutu — Kanal ve kullanıcı bilgisi
 */
export async function handleId(context: TurnContext): Promise<void> {
    const conversationId = context.activity.conversation?.id || 'N/A';
    const userId = context.activity.from?.id || 'N/A';
    const userName = context.activity.from?.name || 'N/A';
    const channelId = context.activity.channelData?.channel?.id || conversationId;
    const teamId = context.activity.channelData?.team?.id || 'N/A';
    const conversationType = context.activity.conversation?.conversationType || 'N/A';

    const card = createInfoCard(
        '🆔 Kanal & Kullanıcı Bilgisi',
        [
            `**Conversation ID:** \`${conversationId}\``,
            `**Channel ID:** \`${channelId}\``,
            `**Team ID:** \`${teamId}\``,
            `**User ID:** \`${userId}\``,
            `**User Name:** ${userName}`,
            `**Conversation Type:** ${conversationType}`,
            `**Admin:** ${isAdmin(userId) ? '✅ Evet' : '❌ Hayır'}`,
        ].join('\n')
    );

    await context.sendActivity({ attachments: [card] });
}

/**
 * /kurulum komutu — Kanalı DB'ye kaydet
 * Kullanım: /kurulum SITE [site_id]
 *           /kurulum DEPARTMAN [department_id]
 *           /kurulum DEVIR_KASA
 *           /kurulum PARTNER [partner_ids]  (Legacy)
 *           /kurulum PROVIDER [department_ids] (Legacy)
 */
export async function handleKurulum(context: TurnContext, args: string): Promise<void> {
    const userId = context.activity.from?.id || '';

    // Admin kontrolü
    if (!isAdmin(userId)) {
        await context.sendActivity({ attachments: [createStatusCard('error', 'Yetkisiz', 'Bu komutu sadece adminler kullanabilir.')] });
        return;
    }

    const parts = args.trim().split(/\s+/);
    const type = parts[0]?.toUpperCase();
    const idValue = parts.slice(1).join(' ');

    if (!type) {
        await context.sendActivity({
            attachments: [
                createStatusCard('warning', 'Kullanım Hatası',
                    'Kullanım:\n' +
                    '`/kurulum SITE [site_id]`\n' +
                    '`/kurulum DEPARTMAN [department_id]`\n' +
                    '`/kurulum DEVIR_KASA`\n' +
                    '`/kurulum GUN_SONU`\n' +
                    '`/kurulum PARTNER [partner_ids]` (Legacy)\n' +
                    '`/kurulum PROVIDER [department_ids]` (Legacy)')
            ]
        });
        return;
    }

    const channelId = context.activity.channelData?.channel?.id
        || context.activity.conversation?.id || '';
    const teamId = context.activity.channelData?.team?.id || '';
    const channelName = context.activity.channelData?.channel?.name
        || context.activity.conversation?.name || '';

    // Artisan tipler
    if (ARTISAN_TYPES.includes(type as TeamsChannelType)) {
        const channel = await upsertTeamsChannel({
            channel_id: channelId,
            team_id: teamId,
            type: type as TeamsChannelType,
            name: channelName,
            site_id: type === 'SITE' ? idValue : undefined,
            department_id: type === 'DEPARTMAN' ? idValue : undefined,
        });

        if (channel) {
            await context.sendActivity({
                attachments: [
                    createStatusCard('success', 'Kurulum Başarılı',
                        `Kanal **${type}** olarak kaydedildi.\n` +
                        `Channel ID: \`${channelId}\`\n` +
                        (idValue ? `ID: \`${idValue}\`` : ''))
                ]
            });
        } else {
            await context.sendActivity({
                attachments: [
                    createStatusCard('error', 'Kurulum Hatası', 'Kanal kaydedilemedi. Lütfen tekrar deneyin.')
                ]
            });
        }
        return;
    }

    // Legacy tipler
    if (type === 'PARTNER' || type === 'PROVIDER') {
        const legacyType: TeamsChannelTypeLegacy = type === 'PARTNER' ? 'SITE2' : 'PROVIDER';
        const channel = await upsertTeamsChannelLegacy({
            channel_id: channelId,
            team_id: teamId,
            type: legacyType,
            name: channelName,
            partner_ids: type === 'PARTNER' ? idValue : undefined,
            department_ids: type === 'PROVIDER' ? idValue : undefined,
        });

        if (channel) {
            await context.sendActivity({
                attachments: [
                    createStatusCard('success', 'Legacy Kurulum Başarılı',
                        `Kanal **${legacyType}** (Legacy) olarak kaydedildi.\n` +
                        `Channel ID: \`${channelId}\`\n` +
                        (idValue ? `IDs: \`${idValue}\`` : ''))
                ]
            });
        } else {
            await context.sendActivity({
                attachments: [
                    createStatusCard('error', 'Kurulum Hatası', 'Legacy kanal kaydedilemedi.')
                ]
            });
        }
        return;
    }

    await context.sendActivity({
        attachments: [
            createStatusCard('warning', 'Geçersiz Tip',
                `\`${type}\` geçerli bir tip değil.\nGeçerli tipler: ${[...ARTISAN_TYPES, 'PARTNER', 'PROVIDER'].join(', ')}`)
        ]
    });
}
