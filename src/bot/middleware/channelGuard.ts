import { TurnContext } from 'botbuilder';
import { getTeamsChannel, getTeamsChannelLegacy, TeamsChannelType, TeamsChannelTypeLegacy } from '../../services/supabase';

/**
 * Kanalın belirli bir tipte olup olmadığını kontrol eder (Artisan).
 * Tip uyuşmazsa false döner ve kullanıcıya bilgi mesajı gönderir.
 */
export async function requireChannelType(
    context: TurnContext,
    allowedTypes: TeamsChannelType[]
): Promise<boolean> {
    const channelId = context.activity.channelData?.channel?.id
        || context.activity.conversation?.id
        || '';

    const channel = await getTeamsChannel(channelId);

    if (!channel) {
        await context.sendActivity('⚠️ Bu kanal henüz kurulum yapılmamış. Önce `/kurulum` komutunu kullanın.');
        return false;
    }

    if (!allowedTypes.includes(channel.type)) {
        await context.sendActivity(
            `⚠️ Bu komut yalnızca **${allowedTypes.join(' / ')}** tipindeki kanallarda çalışır. Bu kanal: **${channel.type}**`
        );
        return false;
    }

    return true;
}

/**
 * Kanalın Legacy tipte olup olmadığını kontrol eder.
 */
export async function requireLegacyChannelType(
    context: TurnContext,
    allowedTypes: TeamsChannelTypeLegacy[]
): Promise<boolean> {
    const channelId = context.activity.channelData?.channel?.id
        || context.activity.conversation?.id
        || '';

    const channel = await getTeamsChannelLegacy(channelId);

    if (!channel) {
        await context.sendActivity('⚠️ Bu kanal Legacy olarak kayıtlı değil.');
        return false;
    }

    if (!allowedTypes.includes(channel.type)) {
        await context.sendActivity(
            `⚠️ Bu komut yalnızca **${allowedTypes.join(' / ')}** tipindeki kanallarda çalışır. Bu kanal: **${channel.type}**`
        );
        return false;
    }

    return true;
}
