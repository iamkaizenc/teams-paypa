/**
 * Error Tracker — Teams Bot
 * 
 * Merkezi hata izleme ve raporlama.
 * Telegram botundaki console.error logging'ini daha organize hale getirir.
 */

interface ErrorEntry {
    timestamp: Date;
    source: string;    // Hatanın kaynağı (ör: "RISK_POLLER", "KASA", "GUNSONU")
    message: string;
    stack?: string;
    context?: Record<string, any>;
}

const errorLog: ErrorEntry[] = [];
const MAX_ERRORS = 100; // Bellekte tutulacak maksimum hata

/**
 * Hata kaydet
 */
export function trackError(source: string, error: Error | string, context?: Record<string, any>): void {
    const entry: ErrorEntry = {
        timestamp: new Date(),
        source,
        message: typeof error === 'string' ? error : error.message,
        stack: typeof error === 'string' ? undefined : error.stack,
        context,
    };

    errorLog.push(entry);

    // Bellekteki hata sayısını sınırla
    if (errorLog.length > MAX_ERRORS) {
        errorLog.splice(0, errorLog.length - MAX_ERRORS);
    }

    // Console'a da yaz
    console.error(`❌ [${source}] ${entry.message}`);
    if (entry.stack) console.error(entry.stack);
}

/**
 * Son hataları getir
 */
export function getRecentErrors(count: number = 10): ErrorEntry[] {
    return errorLog.slice(-count);
}

/**
 * Belirli kaynaktaki hataları getir
 */
export function getErrorsBySource(source: string, count: number = 10): ErrorEntry[] {
    return errorLog.filter(e => e.source === source).slice(-count);
}

/**
 * Toplam hata istatistikleri
 */
export function getErrorStats(): {
    total: number;
    bySource: Record<string, number>;
    lastError?: ErrorEntry;
} {
    const bySource: Record<string, number> = {};
    for (const entry of errorLog) {
        bySource[entry.source] = (bySource[entry.source] || 0) + 1;
    }

    return {
        total: errorLog.length,
        bySource,
        lastError: errorLog.length > 0 ? errorLog[errorLog.length - 1] : undefined,
    };
}

/**
 * Hata logunu temizle
 */
export function clearErrors(): void {
    errorLog.length = 0;
}
