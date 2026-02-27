/**
 * Cron Handler — Teams Bot
 * 
 * Risk poller, health check gibi periyodik görevleri yöneten API endpoint'i.
 * Vercel veya Azure Functions'tan çağrılabilir.
 * 
 * Vercel: vercel.json'da cron schedule tanımlanır → bu endpoint'e GET gönderilir
 * Azure Functions: Timer trigger ile çağrılır
 */
import { runRiskPollerTick } from '../services/risk-poller';
import { getErrorStats } from '../helpers/error-tracker';

/**
 * Risk cron handler — Vercel/Azure'dan çağrılır
 * Her dakikada 1 kez çalıştırılması önerilir.
 */
export async function handleRiskCron(): Promise<{
    ok: boolean;
    message: string;
    timestamp: string;
    duration: number;
    result?: any;
    errors?: any;
}> {
    const timestamp = new Date().toISOString();
    const startTime = Date.now();

    console.error(`⏱️ [RISK_CRON] ${timestamp} - Cron job tetiklendi`);

    try {
        const result = await runRiskPollerTick();
        const duration = Date.now() - startTime;

        console.error(`✅ [RISK_CRON] Tamamlandı (${duration}ms)`);

        return {
            ok: result.success,
            message: result.success ? 'Risk cron ok' : `Risk cron hata: ${result.error}`,
            timestamp,
            duration,
            result: result.snapshot ? {
                dpCount: result.snapshot.items.length,
                updatedAt: result.snapshot.updatedAt.toISOString(),
            } : undefined,
        };
    } catch (error: any) {
        const duration = Date.now() - startTime;
        console.error(`❌ [RISK_CRON] Kritik hata (${duration}ms):`, error.message);

        return {
            ok: false,
            message: `Risk cron error: ${error.message}`,
            timestamp,
            duration,
            errors: getErrorStats(),
        };
    }
}

/**
 * Health check handler
 */
export async function handleHealthCheck(): Promise<{
    ok: boolean;
    uptime: number;
    timestamp: string;
    errors: ReturnType<typeof getErrorStats>;
}> {
    return {
        ok: true,
        uptime: process.uptime(),
        timestamp: new Date().toISOString(),
        errors: getErrorStats(),
    };
}
