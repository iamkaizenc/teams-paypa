import { CardFactory, Attachment } from 'botbuilder';

/**
 * Basit bilgi kartı oluşturur.
 */
export function createInfoCard(title: string, body: string): Attachment {
    return CardFactory.adaptiveCard({
        type: 'AdaptiveCard',
        $schema: 'http://adaptivecards.io/schemas/adaptive-card.json',
        version: '1.4',
        body: [
            {
                type: 'TextBlock',
                text: title,
                weight: 'Bolder',
                size: 'Large',
                wrap: true,
            },
            {
                type: 'TextBlock',
                text: body,
                wrap: true,
                spacing: 'Medium',
            },
        ],
    });
}

/**
 * Kasa raporu kartı oluşturur.
 * facts: { title: string, value: string }[] şeklinde key-value çiftleri.
 */
export function createKasaReportCard(
    title: string,
    subtitle: string,
    facts: { title: string; value: string }[],
    footer?: string
): Attachment {
    const body: any[] = [
        {
            type: 'TextBlock',
            text: title,
            weight: 'Bolder',
            size: 'Large',
            wrap: true,
            color: 'Accent',
        },
        {
            type: 'TextBlock',
            text: subtitle,
            wrap: true,
            spacing: 'Small',
            isSubtle: true,
        },
        { type: 'ColumnSet', separator: true, spacing: 'Medium', columns: [] },
        {
            type: 'FactSet',
            facts: facts.map(f => ({ title: f.title, value: f.value })),
            spacing: 'Medium',
        },
    ];

    if (footer) {
        body.push({
            type: 'TextBlock',
            text: footer,
            wrap: true,
            spacing: 'Medium',
            isSubtle: true,
            size: 'Small',
        });
    }

    return CardFactory.adaptiveCard({
        type: 'AdaptiveCard',
        $schema: 'http://adaptivecards.io/schemas/adaptive-card.json',
        version: '1.4',
        body,
    });
}

/**
 * Tablo formatında rapor kartı (site listesi, departman listesi vb.)
 */
export function createTableReportCard(
    title: string,
    headers: string[],
    rows: string[][],
    footer?: string
): Attachment {
    const headerColumns = headers.map(h => ({
        type: 'Column',
        width: 'stretch',
        items: [
            {
                type: 'TextBlock',
                text: h,
                weight: 'Bolder',
                size: 'Small',
                wrap: true,
            },
        ],
    }));

    const dataRows = rows.map(row => ({
        type: 'ColumnSet',
        separator: true,
        spacing: 'Small',
        columns: row.map(cell => ({
            type: 'Column',
            width: 'stretch',
            items: [
                {
                    type: 'TextBlock',
                    text: cell,
                    wrap: true,
                    size: 'Small',
                },
            ],
        })),
    }));

    const body: any[] = [
        {
            type: 'TextBlock',
            text: title,
            weight: 'Bolder',
            size: 'Large',
            wrap: true,
            color: 'Accent',
        },
        {
            type: 'ColumnSet',
            separator: true,
            spacing: 'Medium',
            columns: headerColumns,
        },
        ...dataRows,
    ];

    if (footer) {
        body.push({
            type: 'TextBlock',
            text: footer,
            wrap: true,
            spacing: 'Medium',
            isSubtle: true,
            size: 'Small',
        });
    }

    return CardFactory.adaptiveCard({
        type: 'AdaptiveCard',
        $schema: 'http://adaptivecards.io/schemas/adaptive-card.json',
        version: '1.4',
        body,
    });
}

/**
 * Durum kartı (başarı/hata)
 */
export function createStatusCard(
    status: 'success' | 'error' | 'warning',
    title: string,
    message: string
): Attachment {
    const icons = { success: '✅', error: '❌', warning: '⚠️' };
    const colors: Record<string, string> = { success: 'Good', error: 'Attention', warning: 'Warning' };

    return CardFactory.adaptiveCard({
        type: 'AdaptiveCard',
        $schema: 'http://adaptivecards.io/schemas/adaptive-card.json',
        version: '1.4',
        body: [
            {
                type: 'TextBlock',
                text: `${icons[status]} ${title}`,
                weight: 'Bolder',
                size: 'Medium',
                wrap: true,
                color: colors[status],
            },
            {
                type: 'TextBlock',
                text: message,
                wrap: true,
                spacing: 'Small',
            },
        ],
    });
}
