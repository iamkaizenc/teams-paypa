/**
 * /gunsonu komut handler'ı — Teams Bot
 * 
 * Gün sonu mütabakat raporlarını oluşturur.
 * - /gunsonu SITE → Tüm site raporlarını oluştur
 * - /gunsonu DEPARTMAN → Tüm departman raporlarını oluştur
 * - /gunsonu SITE 2_3_4 → Belirli siteleri filtrele
 */
import { TurnContext, CardFactory } from 'botbuilder';
import { fetchDailyPartners, fetchDailyDepartments } from '../../services/api';
import { getTeamsChannel } from '../../services/supabase';
import { createStatusCard } from '../../cards/cardBuilder';
import { formatCurrency, parseTurkishNumber, formatDate } from '../../helpers/format-teams';

/**
 * Gün sonu verisini Adaptive Card formatına çevir
 */
function createGunSonuCard(entityName: string, entityType: 'SITE' | 'DEPARTMAN', data: {
    fund?: string; turnover?: string; total: string; deposit: string; withdrawal: string;
    deposit_commission: string; withdrawal_commission?: string; transfer?: string;
    fund_amount?: string; transfer_total?: string; transfer_commission?: string;
    payout?: string; expense?: string; issued_at?: string;
}) {
    const fund = data.turnover || data.fund || '0,00';
    const total = data.total || '0,00';
    const deposit = data.deposit || '0,00';
    const withdrawal = data.withdrawal || '0,00';
    const depositCommission = data.deposit_commission || '0,00';

    // Tarih
    let dateStr: string;
    if (data.issued_at) {
        const d = new Date(data.issued_at);
        dateStr = `${d.getDate().toString().padStart(2, '0')}.${(d.getMonth() + 1).toString().padStart(2, '0')}.${d.getFullYear()}`;
    } else {
        dateStr = formatDate();
    }

    const facts: Array<{ title: string; value: string }> = [
        { title: 'Devir', value: fund },
        { title: 'Yatırım', value: deposit },
        { title: 'Çekim', value: withdrawal },
    ];

    // Opsiyonel alanlar (0 olmayan)
    const addIfNonZero = (label: string, val: string | undefined) => {
        if (val && parseTurkishNumber(val) !== 0) facts.push({ title: label, value: val });
    };

    addIfNonZero('Yatırım Komisyonu', depositCommission);
    addIfNonZero('Çekim Komisyonu', data.withdrawal_commission);
    addIfNonZero('Teslimat', data.transfer_total || data.transfer);
    addIfNonZero('Teslimat Komisyonu', data.transfer_commission);
    addIfNonZero('Takviye', data.fund_amount);
    addIfNonZero('Virman', data.payout);
    addIfNonZero('Masraf', data.expense);

    facts.push({ title: '💰 Gün Sonu', value: `**${total}**` });

    return CardFactory.adaptiveCard({
        type: 'AdaptiveCard',
        $schema: 'http://adaptivecards.io/schemas/adaptive-card.json',
        version: '1.4',
        body: [
            { type: 'TextBlock', text: `${entityName} - Mutabakat - ${dateStr}`, weight: 'Bolder', size: 'Medium' },
            { type: 'FactSet', facts },
        ],
    });
}

/**
 * /gunsonu [SITE|DEPARTMAN] [filter] — GUN_SONU kanallarında
 */
export async function handleGunsonu(context: TurnContext, args: string): Promise<void> {
    const channelId = context.activity.channelData?.channel?.id
        || context.activity.conversation?.id || '';

    const channel = await getTeamsChannel(channelId);

    // Gunsonu komutu: GUN_SONU, GUN_SONU_TEST, veya DEVIR_KASA kanallarında çalışır
    if (!channel || !['GUN_SONU', 'GUN_SONU_TEST', 'DEVIR_KASA'].includes(channel.type)) {
        await context.sendActivity({
            attachments: [
                createStatusCard('warning', 'Yetkisiz Kanal', 'Bu komut yalnızca GUN_SONU veya DEVIR_KASA kanallarında çalışır.')
            ]
        });
        return;
    }

    // Argümanları parse et: /gunsonu SITE 2_3_4
    const parts = args.trim().split(/\s+/);
    const entityTypeArg = (parts[0] || '').toUpperCase();
    const filterArg = parts.slice(1).join(' ').trim();

    // Tip belirtilmemişse kullanım bilgisi göster
    if (!entityTypeArg || !['SITE', 'DEPARTMAN', 'PARTNER', 'PROVIDER', 'GENEL'].includes(entityTypeArg)) {
        await context.sendActivity({
            attachments: [CardFactory.adaptiveCard({
                type: 'AdaptiveCard',
                $schema: 'http://adaptivecards.io/schemas/adaptive-card.json',
                version: '1.4',
                body: [
                    { type: 'TextBlock', text: '📊 Gün Sonu Kullanımı', weight: 'Bolder', size: 'Medium' },
                    { type: 'TextBlock', text: '`/gunsonu SITE` — Tüm site raporları', wrap: true },
                    { type: 'TextBlock', text: '`/gunsonu DEPARTMAN` — Tüm departman raporları', wrap: true },
                    { type: 'TextBlock', text: '`/gunsonu SITE 2_3_4` — Belirli siteler', wrap: true },
                    { type: 'TextBlock', text: '`/gunsonu DEPARTMAN 24` — Belirli departman', wrap: true },
                    { type: 'TextBlock', text: '`/gunsonu GENEL` — Genel toplam', wrap: true },
                ],
            })]
        });
        return;
    }

    await context.sendActivity('⏳ Gün sonu verileri yükleniyor...');

    const isTestMode = channel.type === 'GUN_SONU_TEST';

    try {
        if (entityTypeArg === 'SITE' || entityTypeArg === 'PARTNER') {
            const result = await fetchDailyPartners();
            if (!result.success || !result.data || result.data.length === 0) {
                await context.sendActivity({
                    attachments: [
                        createStatusCard('error', 'Veri Yok', result.error || 'Gün sonu partner verisi bulunamadı.')
                    ]
                });
                return;
            }

            // Filtrele
            let dailyData = result.data;
            if (filterArg) {
                const filterIds = filterArg.split('_').map(id => parseInt(id)).filter(id => !isNaN(id));
                if (filterIds.length > 0) {
                    dailyData = dailyData.filter(d => filterIds.includes(d.id));
                }
            }

            if (dailyData.length === 0) {
                await context.sendActivity({
                    attachments: [
                        createStatusCard('warning', 'Filtre Sonucu Boş', 'Belirtilen filtre ile eşleşen veri bulunamadı.')
                    ]
                });
                return;
            }

            // Her partner için Adaptive Card gönder
            for (const partner of dailyData) {
                const calc = partner.calculations;
                const card = createGunSonuCard(partner.partner.name, 'SITE', {
                    turnover: calc.turnover,
                    total: calc.total,
                    deposit: calc.total_deposit.amount,
                    withdrawal: calc.total_withdrawal.amount,
                    deposit_commission: calc.total_deposit.commission,
                    withdrawal_commission: calc.total_withdrawal.commission,
                    transfer: calc.transfer,
                    transfer_commission: calc.transfer_commission,
                    fund_amount: calc.fund,
                    payout: calc.payout,
                    expense: calc.expense,
                    issued_at: partner.issued_at,
                });
                await context.sendActivity({ attachments: [card] });
            }

            // Özet
            await context.sendActivity(`✅ ${isTestMode ? '(TEST) ' : ''}${dailyData.length} site/partner raporu gönderildi.`);

        } else if (entityTypeArg === 'DEPARTMAN' || entityTypeArg === 'PROVIDER') {
            const result = await fetchDailyDepartments();
            if (!result.success || !result.data || result.data.length === 0) {
                await context.sendActivity({
                    attachments: [
                        createStatusCard('error', 'Veri Yok', result.error || 'Gün sonu departman verisi bulunamadı.')
                    ]
                });
                return;
            }

            let dailyData = result.data;
            if (filterArg) {
                const filterIds = filterArg.split('_').map(id => parseInt(id)).filter(id => !isNaN(id));
                if (filterIds.length > 0) {
                    dailyData = dailyData.filter(d => filterIds.includes(d.id));
                }
            }

            if (dailyData.length === 0) {
                await context.sendActivity({
                    attachments: [
                        createStatusCard('warning', 'Filtre Sonucu Boş', 'Belirtilen filtre ile eşleşen veri bulunamadı.')
                    ]
                });
                return;
            }

            for (const dept of dailyData) {
                const calc = dept.calculations;
                const card = createGunSonuCard(dept.department.name, 'DEPARTMAN', {
                    turnover: calc.turnover,
                    total: calc.total,
                    deposit: calc.total_deposit.amount,
                    withdrawal: calc.total_withdrawal.amount,
                    deposit_commission: calc.total_deposit.commission,
                    withdrawal_commission: calc.total_withdrawal.commission,
                    transfer: calc.transfer,
                    transfer_commission: calc.transfer_commission,
                    fund_amount: calc.fund,
                    payout: calc.payout,
                    expense: calc.expense,
                    issued_at: dept.issued_at,
                });
                await context.sendActivity({ attachments: [card] });
            }

            await context.sendActivity(`✅ ${isTestMode ? '(TEST) ' : ''}${dailyData.length} departman raporu gönderildi.`);

        } else if (entityTypeArg === 'GENEL') {
            // Genel toplam: hem partner hem departman fetch et
            const [partnerResult, deptResult] = await Promise.all([
                fetchDailyPartners(),
                fetchDailyDepartments(),
            ]);

            const generalCard = CardFactory.adaptiveCard({
                type: 'AdaptiveCard',
                $schema: 'http://adaptivecards.io/schemas/adaptive-card.json',
                version: '1.4',
                body: [
                    { type: 'TextBlock', text: `Genel - Mutabakat - ${formatDate()}`, weight: 'Bolder', size: 'Medium' },
                    {
                        type: 'FactSet', facts: [
                            { title: 'Site Sayısı', value: `${partnerResult.data?.length || 0}` },
                            { title: 'Departman Sayısı', value: `${deptResult.data?.length || 0}` },
                            { title: 'Veri Durumu', value: partnerResult.success && deptResult.success ? '✅ Başarılı' : '⚠️ Kısmi' },
                        ]
                    },
                ],
            });
            await context.sendActivity({ attachments: [generalCard] });
        }

    } catch (error: any) {
        console.error('❌ /gunsonu hatası:', error);
        await context.sendActivity({
            attachments: [
                createStatusCard('error', 'Hata', error.message || 'Gün sonu verileri alınamadı.')
            ]
        });
    }
}
