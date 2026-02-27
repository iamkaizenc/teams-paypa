/**
 * /anlik komut handler'ı — Teams Bot
 * 
 * Anlık risk durumunu gösterir (Telegram'daki /risk + /anlik karşılığı).
 * Risk poller'ın anlık snapshot'ını çeker ve Adaptive Card olarak gösterir.
 */
import { TurnContext } from 'botbuilder';
import { getRiskSnapshot, analyzeSnapshot, createRiskSummaryCard } from '../../services/risk-poller';
import { createStatusCard } from '../../cards/cardBuilder';
import { trackError } from '../../helpers/error-tracker';

/**
 * /anlik — Anlık risk özeti
 */
export async function handleAnlik(context: TurnContext): Promise<void> {
    await context.sendActivity('⏳ Anlık risk verileri yükleniyor...');

    try {
        const snapshot = await getRiskSnapshot();
        const card = createRiskSummaryCard(snapshot);
        await context.sendActivity({ attachments: [card] });
    } catch (error: any) {
        trackError('ANLIK', error);
        await context.sendActivity({
            attachments: [
                createStatusCard('error', 'Risk Verisi Alınamadı', error.message || 'API bağlantı hatası')
            ]
        });
    }
}
