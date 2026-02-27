/**
 * Teams-specific format helpers.
 * Telegram'daki HTML format helper'ları yerine,
 * düz metin veya Adaptive Card formatı için yardımcılar.
 */

/** Para formatı (Türk Lirası) */
export function formatCurrency(amount: number): string {
    const isNegative = amount < 0;
    const formatted = Math.abs(amount).toLocaleString('tr-TR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
    return isNegative ? `-₺${formatted}` : `₺${formatted}`;
}

/** Türkçe format string'i number'a çevir */
export function parseTurkishNumber(str: string): number {
    if (!str || typeof str !== 'string') return 0;
    const isNegative = str.trim().startsWith('-');
    const cleaned = str.replace(/\./g, '').replace(',', '.');
    const num = parseFloat(cleaned);
    return isNegative ? -Math.abs(num) : num;
}

/** Grup tipi emoji */
export function getGroupTypeEmoji(type: string): string {
    switch (type) {
        case 'DEVIR_KASA': return '🏦';
        case 'SITE': return '🌐';
        case 'DEPARTMAN': return '🏢';
        case 'GUN_SONU': return '📊';
        case 'GUN_SONU_TEST': return '🧪';
        case 'SITE2': return '🌐';
        case 'PROVIDER': return '🔌';
        default: return '📁';
    }
}

/** Tarih formatı (DD.MM.YYYY) */
export function formatDate(date?: Date | string): string {
    const d = date ? new Date(date) : new Date();
    const day = d.getDate().toString().padStart(2, '0');
    const month = (d.getMonth() + 1).toString().padStart(2, '0');
    const year = d.getFullYear();
    return `${day}.${month}.${year}`;
}

/** Saat formatı (HH:MM) */
export function formatTime(date?: Date | string): string {
    const d = date ? new Date(date) : new Date();
    return d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
}

/**
 * Balance item listesini FactSet formatına çevir (Adaptive Card için).
 * Her item { title, value } formatında döner.
 */
export function balanceItemsToFacts(
    items: Array<{ name: string; balance: number }>,
    nameKey: string = 'name'
): Array<{ title: string; value: string }> {
    return items.map(item => ({
        title: `${item.balance > 0 ? '●' : item.balance < 0 ? '✗' : '○'} ${(item as any)[nameKey] || item.name || '?'}`,
        value: formatCurrency(item.balance),
    }));
}
