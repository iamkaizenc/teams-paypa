/**
 * Kasa komut handler'ları — /kasa, /site, /departman, /anlik
 */
import { TurnContext } from 'botbuilder';
import { fetchSiteBalances, fetchDepartmentBalances } from '../../services/api';
import { getTeamsChannel } from '../../services/supabase';
import { createKasaReportCard, createTableReportCard, createStatusCard } from '../../cards/cardBuilder';
import { formatCurrency } from '../../helpers/format-teams';

/**
 * /kasa komutu — Grubun site veya departman kasa raporu
 */
export async function handleKasa(context: TurnContext): Promise<void> {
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

    if (channel.type === 'DEVIR_KASA') {
        await context.sendActivity({
            attachments: [
                createStatusCard('warning', 'Yanlış Kanal', 'DEVIR_KASA kanalında `/site` veya `/departman` komutlarını kullanın.')
            ]
        });
        return;
    }

    // Loading mesajı
    const loadingMsg = await context.sendActivity('⏳ Kasa verisi yükleniyor...');

    try {
        if (channel.type === 'SITE') {
            const siteId = channel.site_id;
            if (!siteId) {
                await context.sendActivity({
                    attachments: [
                        createStatusCard('error', 'Site ID Eksik', 'Bu kanalın site_id bilgisi tanımlanmamış.')
                    ]
                });
                return;
            }

            const result = await fetchSiteBalances(siteId as any, false, true);
            if (!result.success || !result.data) {
                await context.sendActivity({
                    attachments: [
                        createStatusCard('error', 'API Hatası', result.error || 'Site kasa verisi alınamadı.')
                    ]
                });
                return;
            }

            // Detail verisi — object formatında gelir
            const data = result.data as any;
            if (typeof data === 'object' && !Array.isArray(data)) {
                const entries = Object.entries(data);
                const facts = entries.map(([id, site]: [string, any]) => ({
                    title: site.name || `Site ${id}`,
                    value: site.total || '0,00',
                }));
                const card = createKasaReportCard(
                    `💰 ${channel.name || 'Site'} Kasa`,
                    `Site ID: ${siteId}`,
                    facts,
                    `📅 ${new Date().toLocaleDateString('tr-TR')}`
                );
                await context.sendActivity({ attachments: [card] });
            }
        } else if (channel.type === 'DEPARTMAN') {
            const deptId = channel.department_id;
            if (!deptId) {
                await context.sendActivity({
                    attachments: [
                        createStatusCard('error', 'Departman ID Eksik', 'Bu kanalın department_id bilgisi tanımlanmamış.')
                    ]
                });
                return;
            }

            const result = await fetchDepartmentBalances(deptId as any, false, true);
            if (!result.success || !result.data) {
                await context.sendActivity({
                    attachments: [
                        createStatusCard('error', 'API Hatası', result.error || 'Departman kasa verisi alınamadı.')
                    ]
                });
                return;
            }

            const data = result.data as any;
            if (typeof data === 'object' && !Array.isArray(data)) {
                const facts: { title: string; value: string }[] = [];
                if (data.total) facts.push({ title: 'Toplam Bakiye', value: data.total });
                if (data.deposit) facts.push({ title: 'Yatırım', value: data.deposit });
                if (data.withdrawal) facts.push({ title: 'Çekim', value: data.withdrawal });
                if (data.deposit_commission) facts.push({ title: 'Yatırım Komisyonu', value: data.deposit_commission });

                const card = createKasaReportCard(
                    `💰 ${channel.name || 'Departman'} Kasa`,
                    `Departman ID: ${deptId}`,
                    facts,
                    `📅 ${new Date().toLocaleDateString('tr-TR')}`
                );
                await context.sendActivity({ attachments: [card] });
            }
        } else {
            await context.sendActivity({
                attachments: [
                    createStatusCard('warning', 'Desteklenmeyen Tip', `Bu komut ${channel.type} kanallarında çalışmaz.`)
                ]
            });
        }
    } catch (error: any) {
        console.error('❌ /kasa hatası:', error);
        await context.sendActivity({
            attachments: [
                createStatusCard('error', 'Hata', error.message || 'Kasa verisi alınamadı.')
            ]
        });
    }
}

/**
 * /site komutu — Tüm site kasaları (DEVIR_KASA kanallarında)
 */
export async function handleSite(context: TurnContext): Promise<void> {
    const channelId = context.activity.channelData?.channel?.id
        || context.activity.conversation?.id || '';

    const channel = await getTeamsChannel(channelId);

    if (!channel || channel.type !== 'DEVIR_KASA') {
        await context.sendActivity({
            attachments: [
                createStatusCard('warning', 'Sadece DEVIR_KASA', 'Bu komut yalnızca DEVIR_KASA kanallarında çalışır.')
            ]
        });
        return;
    }

    await context.sendActivity('⏳ Tüm site kasaları yükleniyor...');

    try {
        const result = await fetchSiteBalances(undefined, true);
        if (!result.success || !result.data) {
            await context.sendActivity({
                attachments: [
                    createStatusCard('error', 'API Hatası', result.error || 'Site kasaları alınamadı.')
                ]
            });
            return;
        }

        const sites = result.data as any[];
        if (!sites.length) {
            await context.sendActivity({
                attachments: [
                    createStatusCard('warning', 'Veri Yok', 'Gösterilecek site verisi bulunamadı.')
                ]
            });
            return;
        }

        const headers = ['Site', 'Bakiye'];
        const rows = sites.map(s => [s.name || s.site_name, formatCurrency(s.balance)]);

        // Toplam satır ekle
        if (result.total_balance !== undefined) {
            rows.push(['**Toplam**', `**${formatCurrency(result.total_balance)}**`]);
        }

        const card = createTableReportCard(
            '🌐 Tüm Site Kasaları',
            headers,
            rows,
            `📅 ${new Date().toLocaleDateString('tr-TR')} ${new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}`
        );
        await context.sendActivity({ attachments: [card] });
    } catch (error: any) {
        console.error('❌ /site hatası:', error);
        await context.sendActivity({
            attachments: [
                createStatusCard('error', 'Hata', error.message || 'Site kasaları alınamadı.')
            ]
        });
    }
}

/**
 * /departman komutu — Tüm departman kasaları (DEVIR_KASA kanallarında)
 */
export async function handleDepartman(context: TurnContext): Promise<void> {
    const channelId = context.activity.channelData?.channel?.id
        || context.activity.conversation?.id || '';

    const channel = await getTeamsChannel(channelId);

    if (!channel || channel.type !== 'DEVIR_KASA') {
        await context.sendActivity({
            attachments: [
                createStatusCard('warning', 'Sadece DEVIR_KASA', 'Bu komut yalnızca DEVIR_KASA kanallarında çalışır.')
            ]
        });
        return;
    }

    await context.sendActivity('⏳ Tüm departman kasaları yükleniyor...');

    try {
        const result = await fetchDepartmentBalances(undefined, true);
        if (!result.success || !result.data) {
            await context.sendActivity({
                attachments: [
                    createStatusCard('error', 'API Hatası', result.error || 'Departman kasaları alınamadı.')
                ]
            });
            return;
        }

        const departments = result.data as any[];
        if (!departments.length) {
            await context.sendActivity({
                attachments: [
                    createStatusCard('warning', 'Veri Yok', 'Gösterilecek departman verisi bulunamadı.')
                ]
            });
            return;
        }

        const headers = ['Departman', 'Bakiye'];
        const rows = departments.map(d => [d.name || d.department_name, formatCurrency(d.balance)]);

        if (result.total_balance !== undefined) {
            rows.push(['**Toplam**', `**${formatCurrency(result.total_balance)}**`]);
        }

        const card = createTableReportCard(
            '🏢 Tüm Departman Kasaları',
            headers,
            rows,
            `📅 ${new Date().toLocaleDateString('tr-TR')} ${new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}`
        );
        await context.sendActivity({ attachments: [card] });
    } catch (error: any) {
        console.error('❌ /departman hatası:', error);
        await context.sendActivity({
            attachments: [
                createStatusCard('error', 'Hata', error.message || 'Departman kasaları alınamadı.')
            ]
        });
    }
}
