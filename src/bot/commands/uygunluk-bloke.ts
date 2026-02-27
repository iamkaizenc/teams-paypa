/**
 * /uygunluk ve /bloke komut handler'ları — Teams Bot
 * 
 * Telegram botundaki mantığın Teams versiyonu:
 * - /uygunluk 80k+70k+60k → Hedef kanala formatlanmış mesaj gönderir
 * - /bloke 20k+30k → Hedef kanala formatlanmış bloke mesajı gönderir
 * 
 * NOT: Teams'te proaktif mesaj (başka bir kanala gönderim) için
 * ConversationReference kaydedilmeli. Şimdilik mesajı aynı kanala gönderiyoruz.
 * Azure Bot Registration yapıldıktan sonra proaktif mesaj eklenecek.
 */
import { TurnContext, CardFactory } from 'botbuilder';
import { getTeamsChannel, upsertTeamsChannel } from '../../services/supabase';
import { createStatusCard } from '../../cards/cardBuilder';
import { formatDate } from '../../helpers/format-teams';

/**
 * Uygunluk/bloke kısaltmasını parse eder.
 * "60k" → 60, "1m" → 1000, "500" → 500
 */
function parseShorthand(value: string): number {
    const cleaned = value.trim().toLowerCase();
    if (cleaned.endsWith('m')) {
        const num = parseFloat(cleaned.slice(0, -1));
        return isNaN(num) ? 0 : num * 1000;
    } else if (cleaned.endsWith('k')) {
        const num = parseFloat(cleaned.slice(0, -1));
        return isNaN(num) ? 0 : num;
    }
    const num = parseFloat(cleaned);
    return isNaN(num) ? 0 : num;
}

/** Toplamı formatla: 110 → "110K", 1500 → "1.5M" */
function formatTotal(total: number): string {
    if (total >= 1000) return `${total / 1000}M`;
    return `${total}K`;
}

/** Değerleri büyük harfle normalize et: "60k" → "60K", "1m" → "1M" */
function normalizeValues(values: string[]): string {
    return values.map(v => {
        const cleaned = v.trim().toUpperCase();
        if (cleaned.endsWith('K') || cleaned.endsWith('M')) return cleaned;
        return `${cleaned}K`;
    }).join(',');
}

/**
 * /uygunluk <değerler> — DEPARTMAN kanallarında
 */
export async function handleUygunluk(context: TurnContext, args: string): Promise<void> {
    const channelId = context.activity.channelData?.channel?.id
        || context.activity.conversation?.id || '';

    const channel = await getTeamsChannel(channelId);

    if (!channel) {
        await context.sendActivity({
            attachments: [
                createStatusCard('warning', 'Kanal Kayıtlı Değil', 'Bu kanal henüz kurulum yapılmamış. `/kurulum` komutunu kullanın.')
            ]
        });
        return;
    }

    if (channel.type !== 'DEPARTMAN') {
        await context.sendActivity({
            attachments: [
                createStatusCard('warning', 'Yalnızca DEPARTMAN', 'Bu komut sadece DEPARTMAN kanallarında çalışır.')
            ]
        });
        return;
    }

    const departmanAdi = channel.name || 'Bilinmeyen Departman';

    // Argüman yoksa: mevcut uygunluk değerini göster
    if (!args || args.trim().length === 0) {
        if (channel.last_uygunluk_value) {
            await context.sendActivity({
                attachments: [CardFactory.adaptiveCard({
                    type: 'AdaptiveCard',
                    $schema: 'http://adaptivecards.io/schemas/adaptive-card.json',
                    version: '1.4',
                    body: [
                        { type: 'TextBlock', text: '❌ Uygunluk değerleri belirtilmedi', weight: 'Bolder', size: 'Medium', color: 'Attention' },
                        {
                            type: 'FactSet', facts: [
                                { title: 'Departman', value: departmanAdi },
                                { title: 'Anlık Uygunluk', value: channel.last_uygunluk_value },
                            ]
                        },
                        { type: 'TextBlock', text: '**Kullanım:** `/uygunluk 80k+70k+70k+60k+50k`', wrap: true },
                    ],
                })]
            });
        } else {
            await context.sendActivity({
                attachments: [
                    createStatusCard('error', 'Kullanım Hatası', 'Uygunluk değerleri belirtilmedi.\n\n**Kullanım:** `/uygunluk 80k+70k+70k+60k+50k`')
                ]
            });
        }
        return;
    }

    // Parse: "80k+70k+60k" → ["80k", "70k", "60k"]
    const values = args.split('+').map(v => v.trim()).filter(v => v.length > 0);
    if (values.length === 0) {
        await context.sendActivity({
            attachments: [
                createStatusCard('error', 'Geçersiz Değer', 'Geçerli uygunluk değeri bulunamadı.')
            ]
        });
        return;
    }

    // Toplamı hesapla
    let toplam = 0;
    values.forEach(v => { toplam += parseShorthand(v); });

    const formatted = normalizeValues(values);
    const toplamStr = formatTotal(toplam);

    // Adaptive Card ile rapor oluştur
    const reportCard = CardFactory.adaptiveCard({
        type: 'AdaptiveCard',
        $schema: 'http://adaptivecards.io/schemas/adaptive-card.json',
        version: '1.4',
        body: [
            { type: 'TextBlock', text: '📤 Uygunluk Bildirimi', weight: 'Bolder', size: 'Large', color: 'Good' },
            {
                type: 'ColumnSet', columns: [
                    {
                        type: 'Column', width: 'auto', items: [
                            { type: 'TextBlock', text: '📌', size: 'ExtraLarge' },
                        ]
                    },
                    {
                        type: 'Column', width: 'stretch', items: [
                            { type: 'TextBlock', text: departmanAdi, weight: 'Bolder', size: 'Medium' },
                            { type: 'TextBlock', text: `📤 ${formatted}`, spacing: 'Small' },
                            { type: 'TextBlock', text: `🟰 TOPLAM: **${toplamStr}**`, weight: 'Bolder', spacing: 'Small' },
                        ]
                    },
                ]
            },
            { type: 'TextBlock', text: `📅 ${formatDate()} • 👤 ${context.activity.from?.name || 'Bilinmeyen'}`, size: 'Small', isSubtle: true },
        ],
    });

    // Mesajı gönder
    await context.sendActivity({ attachments: [reportCard] });

    // Supabase'e kaydet
    try {
        await upsertTeamsChannel({
            channel_id: channelId,
            type: channel.type,
            name: channel.name || undefined,
            site_id: channel.site_id || undefined,
            department_id: channel.department_id || undefined,
            last_uygunluk_value: formatted,
        });
        console.error(`✅ [UYGUNLUK] Uygunluk değeri kaydedildi: ${formatted}`);
    } catch (err) {
        console.error('⚠️ [UYGUNLUK] Supabase kayıt hatası:', err);
    }
}

/**
 * /bloke <değerler> — DEPARTMAN kanallarında
 */
export async function handleBloke(context: TurnContext, args: string): Promise<void> {
    const channelId = context.activity.channelData?.channel?.id
        || context.activity.conversation?.id || '';

    const channel = await getTeamsChannel(channelId);

    if (!channel) {
        await context.sendActivity({
            attachments: [
                createStatusCard('warning', 'Kanal Kayıtlı Değil', 'Bu kanal henüz kurulum yapılmamış. `/kurulum` komutunu kullanın.')
            ]
        });
        return;
    }

    if (channel.type !== 'DEPARTMAN') {
        await context.sendActivity({
            attachments: [
                createStatusCard('warning', 'Yalnızca DEPARTMAN', 'Bu komut sadece DEPARTMAN kanallarında çalışır.')
            ]
        });
        return;
    }

    const departmanAdi = channel.name || 'Bilinmeyen Departman';

    // Argüman yoksa: mevcut bloke değerini göster
    if (!args || args.trim().length === 0) {
        if (channel.last_bloke_value) {
            await context.sendActivity({
                attachments: [CardFactory.adaptiveCard({
                    type: 'AdaptiveCard',
                    $schema: 'http://adaptivecards.io/schemas/adaptive-card.json',
                    version: '1.4',
                    body: [
                        { type: 'TextBlock', text: '❌ Bloke değerleri belirtilmedi', weight: 'Bolder', size: 'Medium', color: 'Attention' },
                        {
                            type: 'FactSet', facts: [
                                { title: 'Departman', value: departmanAdi },
                                { title: 'Anlık Bloke', value: channel.last_bloke_value },
                            ]
                        },
                        { type: 'TextBlock', text: '**Kullanım:** `/bloke 20k` veya `/bloke 20k+30k+40k`', wrap: true },
                    ],
                })]
            });
        } else {
            await context.sendActivity({
                attachments: [
                    createStatusCard('error', 'Kullanım Hatası', 'Bloke değerleri belirtilmedi.\n\n**Kullanım:** `/bloke 20k` veya `/bloke 20k+30k+40k`')
                ]
            });
        }
        return;
    }

    // Parse
    const values = args.split('+').map(v => v.trim()).filter(v => v.length > 0);
    if (values.length === 0) {
        await context.sendActivity({
            attachments: [
                createStatusCard('error', 'Geçersiz Değer', 'Geçerli bloke değeri bulunamadı.')
            ]
        });
        return;
    }

    let toplam = 0;
    values.forEach(v => { toplam += parseShorthand(v); });

    const formatted = normalizeValues(values);
    const toplamStr = formatTotal(toplam);

    // Adaptive Card ile bloke raporu
    const reportCard = CardFactory.adaptiveCard({
        type: 'AdaptiveCard',
        $schema: 'http://adaptivecards.io/schemas/adaptive-card.json',
        version: '1.4',
        body: [
            { type: 'TextBlock', text: '🚫 Bloke Bildirimi', weight: 'Bolder', size: 'Large', color: 'Attention' },
            {
                type: 'ColumnSet', columns: [
                    {
                        type: 'Column', width: 'auto', items: [
                            { type: 'TextBlock', text: '📌', size: 'ExtraLarge' },
                        ]
                    },
                    {
                        type: 'Column', width: 'stretch', items: [
                            { type: 'TextBlock', text: departmanAdi, weight: 'Bolder', size: 'Medium' },
                            { type: 'TextBlock', text: `🚫 ${formatted}`, spacing: 'Small' },
                            { type: 'TextBlock', text: `🟰 TOPLAM: **${toplamStr}**`, weight: 'Bolder', spacing: 'Small' },
                            { type: 'TextBlock', text: `📅 ${formatDate()}`, size: 'Small', isSubtle: true, spacing: 'Small' },
                        ]
                    },
                ]
            },
            { type: 'TextBlock', text: `👤 ${context.activity.from?.name || 'Bilinmeyen'}`, size: 'Small', isSubtle: true },
        ],
    });

    await context.sendActivity({ attachments: [reportCard] });

    // Supabase'e kaydet
    try {
        await upsertTeamsChannel({
            channel_id: channelId,
            type: channel.type,
            name: channel.name || undefined,
            site_id: channel.site_id || undefined,
            department_id: channel.department_id || undefined,
            last_bloke_value: formatted,
        });
        console.error(`✅ [BLOKE] Bloke değeri kaydedildi: ${formatted}`);
    } catch (err) {
        console.error('⚠️ [BLOKE] Supabase kayıt hatası:', err);
    }
}
