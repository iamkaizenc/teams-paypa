import {
    TeamsActivityHandler,
    TurnContext,
    MessageFactory,
} from 'botbuilder';
import { handleStart, handleId, handleKurulum } from './commands';
import { handleKasa, handleSite, handleDepartman } from './commands/kasa';
import { handleUygunluk, handleBloke } from './commands/uygunluk-bloke';
import { handleGunsonu } from './commands/gunsonu';
import { handlePartner, handleProvider } from './commands/legacy';
import { handleAnlik } from './commands/anlik';
import { createStatusCard } from '../cards/cardBuilder';

/**
 * PayPaTeamsBot — TeamsActivityHandler.
 * 
 * Telegram botundaki registerAllCommands + middleware chain'in Teams karşılığı.
 * Gelen mesajları parse eder, komut / metin ayrımı yapar ve ilgili handler'a yönlendirir.
 */
export class PayPaTeamsBot extends TeamsActivityHandler {

    constructor() {
        super();

        // ─── Mesaj geldiğinde ──────────────────────────────
        this.onMessage(async (context: TurnContext, next) => {
            const text = (context.activity.text || '').trim();

            // Bot mention'ını temizle (@PayPaBot kasa → kasa)
            const cleanedText = this.removeMention(context, text);

            console.log(`📥 [MESSAGE] Gelen: "${cleanedText}"`);
            console.log(`👤 [MESSAGE] User: ${context.activity.from?.name} (${context.activity.from?.id})`);
            console.log(`💬 [MESSAGE] Conv: ${context.activity.conversation?.id}`);

            // Komutu parse et
            const { command, args } = this.parseCommand(cleanedText);

            if (command) {
                await this.routeCommand(context, command, args);
            } else {
                // Komut değilse bilgi mesajı
                await context.sendActivity(
                    'ℹ️ Komut tanınmadı. Kullanılabilir komutları görmek için `/start` yazın.'
                );
            }

            await next();
        });

        // ─── Bot kanala eklendiğinde ──────────────────────
        this.onMembersAdded(async (context, next) => {
            const membersAdded = context.activity.membersAdded || [];
            for (const member of membersAdded) {
                if (member.id !== context.activity.recipient?.id) {
                    continue; // Sadece bot eklendiğinde mesaj gönder
                }
                const card = createStatusCard(
                    'success',
                    'PAYPA Bot Aktif',
                    'Bot bu kanala başarıyla eklendi. Başlamak için `/kurulum [TIP]` komutunu kullanın.'
                );
                await context.sendActivity({ attachments: [card] });
            }
            await next();
        });

    }

    /**
     * Bot mention'ını metinden temizle.
     * Teams'te mesajlar genelde "<at>BotName</at> komut" formatında gelir.
     */
    private removeMention(context: TurnContext, text: string): string {
        const mentions = context.activity.entities?.filter(e => e.type === 'mention') || [];
        let cleanText = text;
        for (const mention of mentions) {
            if (mention.mentioned?.id === context.activity.recipient?.id) {
                const mentionText = mention.text || '';
                cleanText = cleanText.replace(mentionText, '').trim();
            }
        }
        cleanText = cleanText.replace(/<at[^>]*>.*?<\/at>/gi, '').trim();
        return cleanText;
    }

    /**
     * Metni komut + argüman olarak parse et.
     * "/" ön eki opsiyoneldir (Teams'te genellikle mention ile kullanılır).
     */
    private parseCommand(text: string): { command: string | null; args: string } {
        if (!text) return { command: null, args: '' };
        const match = text.match(/^\/?(\w+)\s*(.*)/s);
        if (!match) return { command: null, args: '' };
        return {
            command: match[1].toLowerCase(),
            args: match[2]?.trim() || '',
        };
    }

    /**
     * Komut yönlendirici — Telegram botundaki registerAllCommands karşılığı.
     */
    private async routeCommand(context: TurnContext, command: string, args: string): Promise<void> {
        console.log(`🎯 [COMMAND] Routing: /${command} args="${args}"`);

        switch (command) {
            case 'start':
            case 'baslat':
                await handleStart(context);
                break;

            case 'id':
                await handleId(context);
                break;

            case 'kurulum':
            case 'setup':
                await handleKurulum(context, args);
                break;

            // ─── Kasa komutları ──────────────────────────────
            case 'kasa':
                await handleKasa(context);
                break;

            case 'site':
            case 'siteler':
                await handleSite(context);
                break;

            case 'departman':
            case 'departmanlar':
                await handleDepartman(context);
                break;

            case 'anlik':
            case 'risk':
                await handleAnlik(context);
                break;

            // ─── Uygunluk / Bloke (Faz 4) ───────────────────
            case 'uygunluk':
                await handleUygunluk(context, args);
                break;

            case 'bloke':
                await handleBloke(context, args);
                break;

            case 'gunsonu':
            case 'gunsonular':
                await handleGunsonu(context, args);
                break;

            case 'partner':
                await handlePartner(context);
                break;

            case 'provider':
                await handleProvider(context);
                break;

            case 'yardim':
            case 'help':
                await handleStart(context);
                break;

            default:
                await context.sendActivity(
                    `⚠️ \`/${command}\` tanınmayan bir komut. \`/start\` yazarak komut listesini görebilirsiniz.`
                );
                break;
        }
    }
}
